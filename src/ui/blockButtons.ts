import { EditorView, ViewPlugin, type PluginValue, type ViewUpdate } from "@codemirror/view";
import { Menu, setIcon } from "obsidian";
import { blocksAt, drawnBlocks, isObsidianCallout, type Block } from "../core/blocks.ts";
import { addItems, applyTo, viewTarget, type Target } from "./blocks.ts";

/**
 * A button on each callout and image Composure can style (CCP-23), which opens the block's options in a
 * menu. Choosing goes through the same path as the editor menu (src/ui/blocks.ts): one edit, one undo
 * step, only on an explicit choice.
 *
 * Live Preview only: Reading View is for reading, so it has no buttons (owner, 2026-12-16). The button goes
 * in Obsidian's own hover bar on the drawn block (`div.embed-actions`, where its "Edit this block" button and
 * Patchwork's button are). That bar is not public API: where it is missing, a bar with the same classes is
 * made. Only top-level callouts get a button (owner, 2026-12-17): a callout inside another is styled from
 * the editor menu or the command, and so is a callout of a type Obsidian does not define, which may be
 * another plugin's device (owner, 2026-12-22, CCP-46). The buttons are always shown: block options are what the plugin is for, so
 * there is no setting to hide them (owner, 2026-12-21, CCP-35).
 */

export const BUTTON_CLASS = "composure-companion-block-button";
/** On the bar that holds the button, so styles.css needs no `:has()`. */
const BAR_CLASS = "composure-companion-actions";
/** Marks a bar the plugin made because Obsidian's was missing, so it is removed with the button. */
const OWN_BAR = "composure-companion-own-actions";
const SECTION = "composure-companion";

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
  bar.addClass(BAR_CLASS);
}

function removeButton(button: HTMLElement): void {
  const bar = button.parentElement;
  button.remove();
  bar?.removeClass(BAR_CLASS);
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
            // The widget draws one top-level callout; callouts inside it get no button. Nor does a callout
            // of a type that is not Obsidian's own: it may be another plugin's device (CCP-46).
            const anchor = calloutAnchor(view, widget, text);
            if (anchor === null) continue;
            if (!isObsidianCallout(text, anchor)) {
              widget.querySelectorAll<HTMLElement>(`:scope > .embed-actions > .${BUTTON_CLASS}`).forEach(removeButton);
              continue;
            }
            setButton(widget, "callout", () => {
              const at = calloutAnchor(view, widget, view.state.doc.toString());
              return at === null ? null : { target: viewTarget(view, at), kind: "callout" };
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

/** The header offset of the top-level callout a Live Preview callout widget draws. */
function calloutAnchor(view: EditorView, widget: HTMLElement, text: string): number | null {
  const pos = posAt(view, widget);
  if (pos === null) return null;
  return drawnBlocks(text, view.state.doc.lineAt(pos).number - 1).callouts[0] ?? null;
}
