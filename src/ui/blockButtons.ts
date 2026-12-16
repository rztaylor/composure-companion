import { EditorView, ViewPlugin, type PluginValue, type ViewUpdate } from "@codemirror/view";
import { MarkdownView, Menu, setIcon, type App, type MarkdownPostProcessorContext } from "obsidian";
import { blocksAt, drawnBlocks, type Block } from "../core/blocks.ts";
import { addItems, applyTo, editorTargetAt, viewTarget, type Target } from "./blocks.ts";

/**
 * A button on each callout and image Composure can style (CCP-23), which opens the block's options in a
 * menu. Choosing goes through the same path as the editor menu (src/ui/blocks.ts): one edit, one undo
 * step, only on an explicit choice.
 *
 * Live Preview: the button goes in Obsidian's own hover bar on the drawn block (`div.embed-actions`, where
 * its "Edit this block" button and Patchwork's button are). That bar is not public API: where it is
 * missing, a bar with the same classes is made. Reading View has no such bar, so the plugin adds its own
 * (styled by BUTTON_CSS). A drawn element is matched to the text by its place among the blocks drawn
 * from the same lines (`drawnBlocks`); where the counts differ, no button is added.
 */

export const BUTTON_CLASS = "composure-companion-block-button";
const OWN_BAR = "composure-companion-own-actions";
/** Body class set when the setting turns the buttons off. */
export const BUTTONS_OFF_CLASS = "composure-companion-no-block-buttons";
const SECTION = "composure-companion";
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i;

export const BUTTON_CSS = `
body.${BUTTONS_OFF_CLASS} .embed-actions > .${BUTTON_CLASS}.embed-action { display: none; }
.embed-actions .${BUTTON_CLASS}:not(:last-child) { margin-inline-end: var(--size-2-2, 4px); }
.markdown-rendered .callout:has(> .${OWN_BAR}), .markdown-rendered .internal-embed:has(> .${OWN_BAR}) { position: relative; }
.markdown-rendered .${OWN_BAR} {
  position: absolute; top: var(--size-2-2); inset-inline-end: var(--size-2-2); z-index: 2;
  display: flex; gap: var(--size-2-1); opacity: 0; transition: opacity 0.07s ease-out;
}
.markdown-rendered .internal-embed > .${OWN_BAR} {
  top: var(--size-4-2); inset-inline-end: 8px; background-color: var(--embed-actions-background);
  border-radius: var(--embed-actions-radius); box-shadow: var(--embed-actions-shadow);
}
.markdown-rendered .${OWN_BAR} .embed-action {
  padding: var(--size-2-2) var(--size-2-3); display: flex; color: var(--embed-action-color, var(--icon-color));
  border-radius: var(--embed-action-radius, var(--radius-s)); cursor: var(--cursor);
}
.markdown-rendered .${OWN_BAR}:focus-within { opacity: 1; }
@media (hover: hover) {
  .markdown-rendered .callout:hover > .${OWN_BAR}, .markdown-rendered .internal-embed:hover > .${OWN_BAR} { opacity: 1; }
  .markdown-rendered .${OWN_BAR} .embed-action:hover { background-color: var(--background-modifier-hover); }
}
/* On phones and touch screens there is no hover: the button is always shown. */
body.is-mobile .markdown-rendered .${OWN_BAR}, body.is-mobile .cm-content .embed-actions:has(> .${BUTTON_CLASS}) { opacity: 1; pointer-events: auto; }
@media (hover: none) {
  .markdown-rendered .${OWN_BAR}, .cm-content .embed-actions:has(> .${BUTTON_CLASS}) { opacity: 1; pointer-events: auto; }
}
@media print { .${BUTTON_CLASS}, .${OWN_BAR} { display: none; } }
`;

/** What a button acts on, worked out again when it is pressed, from the text at that moment. */
type Resolve = () => { target: Target; kind: Block["kind"] } | null;

const resolvers = new WeakMap<HTMLElement, Resolve>();

function openMenu(button: HTMLElement): void {
  const host = button.parentElement?.parentElement;
  const found = host ? resolvers.get(host)?.() : null;
  if (!found) return;
  const { target, kind } = found;
  const block = blocksAt(target.text, target.offset).find((b) => b.kind === kind);
  if (!block) return;
  const menu = new Menu();
  addItems(menu, block.options, SECTION, (o) => applyTo(target, o.option, !o.on));
  const r = button.getBoundingClientRect();
  menu.showAtPosition({ x: r.left, y: r.bottom + 4 }, button.doc);
}

/** Puts the button on `host` (once) and remembers how to find its block when pressed. */
function setButton(host: HTMLElement, kind: Block["kind"], resolve: Resolve): void {
  resolvers.set(host, resolve);
  if (host.querySelector(`:scope > .embed-actions > .${BUTTON_CLASS}`)) return;
  const bar = host.querySelector<HTMLElement>(":scope > .embed-actions") ?? host.createDiv({ cls: `embed-actions ${OWN_BAR}` });
  const label = kind === "callout" ? "Composure: style this callout" : "Composure: style this image";
  const button = createDiv({ cls: `embed-action ${BUTTON_CLASS}`, attr: { role: "button", tabindex: "0", "aria-label": label, "aria-haspopup": "menu" } });
  setIcon(button, "swatch-book");
  // mousedown, not click: keep the editor from moving its cursor into the block.
  button.addEventListener("mousedown", (e) => { e.preventDefault(); e.stopPropagation(); });
  button.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); openMenu(button); });
  button.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); openMenu(button); }
  });
  bar.prepend(button);
}

function removeButton(button: HTMLElement): void {
  const bar = button.parentElement;
  button.remove();
  if (bar?.hasClass(OWN_BAR) && bar.childElementCount === 0) bar.remove();
}

/** Removes every button under `root` (on unload). */
export function removeButtons(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(`.${BUTTON_CLASS}`).forEach(removeButton);
}

const optionsFor = (text: string, offset: number, kind: Block["kind"]) => blocksAt(text, offset).some((b) => b.kind === kind);

const isImageEl = (el: HTMLElement) =>
  el.tagName === "IMG" ? !el.parentElement?.closest(".internal-embed") : IMAGE_EXT.test(el.getAttribute("src") ?? "");

/** Image embeds drawn in `root` that are not in a callout, a table or an embedded note, in order. */
function drawnImages(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(".internal-embed, img")].filter(
    (el) => !el.parentElement?.closest(".callout, table, .internal-embed") && isImageEl(el),
  );
}

// ---- Live Preview -----------------------------------------------------------------------------------

/** The CodeMirror extension that keeps a button on each drawn callout and image in Live Preview. */
export function livePreviewButtons() {
  return ViewPlugin.fromClass(
    class implements PluginValue {
      private frame = 0;
      private readonly mo: MutationObserver;

      constructor(private readonly view: EditorView) {
        // Callouts and images are drawn after the update that adds them, and images again once loaded.
        this.mo = new MutationObserver(() => this.schedule());
        this.mo.observe(view.contentDOM, { childList: true, subtree: true });
        this.schedule();
      }

      update(u: ViewUpdate): void {
        if (u.docChanged || u.viewportChanged) this.schedule();
      }

      private schedule(): void {
        if (this.frame) return;
        this.frame = (this.view.dom.win ?? window).requestAnimationFrame(() => {
          this.frame = 0;
          this.sweep();
        });
      }

      private sweep(): void {
        const { view } = this;
        if (!view.dom.closest(".is-live-preview")) return removeButtons(view.contentDOM);
        try {
          const text = view.state.doc.toString();
          for (const widget of Array.from(view.contentDOM.querySelectorAll<HTMLElement>(".cm-embed-block.cm-callout"))) {
            const callouts = Array.from(widget.querySelectorAll<HTMLElement>(".callout"));
            const anchors = calloutAnchors(view, widget, text);
            if (!anchors || anchors.length !== callouts.length) continue;
            // The outer callout's button goes in Obsidian's bar on the widget; inner callouts get their own.
            callouts.forEach((c, i) => {
              const host = i === 0 ? widget : c;
              setButton(host, "callout", () => {
                const now = view.state.doc.toString();
                const a = calloutAnchors(view, widget, now);
                return a && a.length === callouts.length ? { target: viewTarget(view, a[i]), kind: "callout" } : null;
              });
            });
          }
          for (const img of Array.from(view.contentDOM.querySelectorAll<HTMLElement>(".cm-line > .image-embed"))) {
            const at = posAt(view, img);
            if (at === null || !optionsFor(text, at, "image")) continue;
            setButton(img, "image", () => {
              const pos = posAt(view, img);
              return pos === null ? null : { target: viewTarget(view, pos), kind: "image" };
            });
          }
        } catch (e) {
          console.warn("Composure Companion: block buttons failed", e);
        }
      }

      destroy(): void {
        if (this.frame) (this.view.dom.win ?? window).cancelAnimationFrame(this.frame);
        this.mo.disconnect();
        removeButtons(this.view.contentDOM);
      }
    },
  );
}

function posAt(view: EditorView, el: HTMLElement): number | null {
  try {
    return view.posAtDOM(el);
  } catch {
    return null;
  }
}

/** The header offsets of the callouts a Live Preview callout widget draws, outer first. */
function calloutAnchors(view: EditorView, widget: HTMLElement, text: string): number[] | null {
  const pos = posAt(view, widget);
  if (pos === null) return null;
  return drawnBlocks(text, view.state.doc.lineAt(pos).number - 1).callouts;
}

// ---- Reading View -----------------------------------------------------------------------------------

/** The Markdown view a drawn element belongs to, for its editor (which keeps the note's text). */
function viewOf(app: App, el: HTMLElement): MarkdownView | null {
  let found: MarkdownView | null = null;
  app.workspace.iterateAllLeaves((leaf) => {
    if (!found && leaf.view instanceof MarkdownView && leaf.view.containerEl.contains(el)) found = leaf.view;
  });
  return found;
}

/** Runs `fn` once Obsidian has loaded the embed: loading replaces what is inside it. */
function whenLoaded(embed: HTMLElement, fn: () => void): void {
  if (embed.hasClass("is-loaded")) return fn();
  const mo = new MutationObserver(() => {
    if (!embed.hasClass("is-loaded")) return;
    mo.disconnect();
    fn();
  });
  mo.observe(embed, { attributes: true, attributeFilter: ["class"] });
}

/** A Markdown post-processor that adds a button to each callout and image in a Reading View section. */
export function readingViewButtons(app: App) {
  return (el: HTMLElement, ctx: MarkdownPostProcessorContext): void => {
    const info = ctx.getSectionInfo(el);
    if (!info) return;
    const anchors = drawnBlocks(info.text, info.lineStart, info.lineEnd);
    const callouts = Array.from(el.querySelectorAll<HTMLElement>(".callout"));
    const images = drawnImages(el);
    // Worked out again when pressed: the section's lines may have moved since it was drawn.
    const resolveFor = (kind: Block["kind"], i: number, host: HTMLElement): Resolve => () => {
      const view = viewOf(app, host);
      const now = ctx.getSectionInfo(el);
      if (!view || !now) return null;
      const text = view.editor.getValue();
      const a = drawnBlocks(text, now.lineStart, now.lineEnd);
      const list = kind === "callout" ? a.callouts : a.images;
      const offset = list[i];
      return offset === undefined ? null : { target: editorTargetAt(view.editor, offset), kind };
    };
    if (anchors.callouts.length === callouts.length)
      callouts.forEach((c, i) => setButton(c, "callout", resolveFor("callout", i, c)));
    if (anchors.images.length === images.length)
      images.forEach((img, i) => {
        if (img.tagName === "IMG" || !optionsFor(info.text, anchors.images[i], "image")) return;
        whenLoaded(img, () => setButton(img, "image", resolveFor("image", i, img)));
      });
  };
}
