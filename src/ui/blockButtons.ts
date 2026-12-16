import { EditorView, ViewPlugin, type PluginValue, type ViewUpdate } from "@codemirror/view";
import { Menu, setIcon } from "obsidian";
import { blocksAt, drawnBlocks, type Block } from "../core/blocks.ts";
import { addItems, applyTo, viewTarget, type Target } from "./blocks.ts";

/**
 * A button on each callout and image Composure can style (CCP-23), which opens the block's options in a
 * menu. Choosing goes through the same path as the editor menu (src/ui/blocks.ts): one edit, one undo
 * step, only on an explicit choice.
 *
 * Live Preview only: Reading View is for reading, so it has no buttons (owner, 2026-12-16). The button goes
 * in Obsidian's own hover bar on the drawn block (`div.embed-actions`, where its "Edit this block" button and
 * Patchwork's button are). That bar is not public API: where it is missing (a callout nested in another),
 * a bar with the same classes is made. A nested callout is matched to the text by its place among the
 * callouts drawn from the same lines (`drawnBlocks`); where the counts differ, no button is added.
 */

export const BUTTON_CLASS = "composure-companion-block-button";
const OWN_BAR = "composure-companion-own-actions";
/** Body class set when the setting turns the buttons off. */
export const BUTTONS_OFF_CLASS = "composure-companion-no-block-buttons";
const SECTION = "composure-companion";

export const BUTTON_CSS = `
body.${BUTTONS_OFF_CLASS} .embed-actions > .${BUTTON_CLASS}.embed-action { display: none; }
.embed-actions .${BUTTON_CLASS}:not(:last-child) { margin-inline-end: var(--size-2-2, 4px); }
/* A callout nested in another has no bar of its own: the plugin's bar, shown while the pointer is over it. */
.cm-embed-block .callout:has(> .${OWN_BAR}) { position: relative; }
.cm-embed-block .callout > .${OWN_BAR} { opacity: 0; }
.cm-embed-block .callout > .${OWN_BAR}:focus-within { opacity: 1; }
@media (hover: hover) {
  .cm-embed-block .callout:hover > .${OWN_BAR} { opacity: 1; }
}
/* On phones and touch screens there is no hover: the button is always shown. */
body.is-mobile .cm-content .embed-actions:has(> .${BUTTON_CLASS}) { opacity: 1; pointer-events: auto; }
@media (hover: none) {
  .cm-content .embed-actions:has(> .${BUTTON_CLASS}) { opacity: 1; pointer-events: auto; }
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
