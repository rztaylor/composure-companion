import { MarkdownView, type Workspace } from "obsidian";
import { propertyStylesheet, type PropertySettings } from "../core/properties.ts";

export const SHOW_ALL_CLASS = "composure-properties-show-all";
const STYLE_ID = "composure-properties-rules";
const SWITCH_CLASS = "composure-properties-switch";

/** Obsidian's Properties editor, as 1.15.1 has it (private API, so every use is guarded). */
interface FoldableEditor {
  collapsed: boolean;
  setCollapse(collapsed: boolean, save?: boolean): void;
}

const isFoldable = (o: unknown): o is FoldableEditor =>
  !!o && typeof o === "object" && typeof (o as FoldableEditor).setCollapse === "function" && "collapsed" in o;

/** The Properties editors of a view: Live Preview's (`metadataEditor`) and Reading View's (a child component). */
function propertyEditors(view: MarkdownView): FoldableEditor[] {
  const v = view as unknown as { metadataEditor?: unknown; _children?: unknown[] };
  const found: FoldableEditor[] = [];
  for (const c of [v.metadataEditor, ...(Array.isArray(v._children) ? v._children : [])]) {
    if (isFoldable(c) && !found.includes(c)) found.push(c);
  }
  return found;
}

/** Plugin-owned look of the Show all switch: quiet text at the end of the Properties heading line. */
const SWITCH_CSS = `
.metadata-container:has(> .${SWITCH_CLASS}) { position: relative; }
.metadata-container > button.${SWITCH_CLASS} {
  position: absolute; inset-inline-end: 0; top: 0;
  display: flex; align-items: center;
  padding: 0 0.25em; border: none; background: none; box-shadow: none; height: auto;
  font-size: var(--font-ui-smaller); font-weight: var(--font-normal); color: var(--text-muted); cursor: pointer;
}
.metadata-container > button.${SWITCH_CLASS}:hover { color: var(--text-normal); background: none; box-shadow: none; }
.metadata-container > button.${SWITCH_CLASS}:focus-visible { outline: 2px solid var(--background-modifier-border-focus); outline-offset: 1px; box-shadow: none; }
`;

/**
 * Applies the property rules to every Markdown view: a stylesheet generated from the rules, Show all as a
 * body class, a switch on each Properties heading line, and folding when a note opens. Display only: it
 * never writes to a note. `detach` removes everything it added.
 */
type SetViewData = (this: MarkdownView, data: string, clear: boolean) => void;

export class PropertyDisplay {
  private style: HTMLStyleElement | null = null;
  private unhook: (() => void) | null = null;

  constructor(
    private readonly workspace: Workspace,
    private settings: PropertySettings,
  ) {}

  update(settings: PropertySettings): void {
    this.settings = settings;
    this.applyStyle();
    this.refresh();
  }

  private applyStyle(): void {
    if (!this.style) {
      this.style = document.head.createEl("style", { attr: { id: STYLE_ID } });
    }
    this.style.textContent = `${SWITCH_CSS}\n${propertyStylesheet(this.settings)}`;
  }

  get showAll(): boolean {
    return document.body.hasClass(SHOW_ALL_CLASS);
  }

  setShowAll(on: boolean): void {
    document.body.toggleClass(SHOW_ALL_CLASS, on);
    this.refresh();
  }

  private markdownViews(): MarkdownView[] {
    return this.workspace
      .getLeavesOfType("markdown")
      .map((leaf) => leaf.view)
      .filter((view): view is MarkdownView => view instanceof MarkdownView);
  }

  /**
   * Fold Properties each time a note is loaded into a view, and fold the notes open now.
   *
   * Obsidian loads a note after its `file-open` event and, in `setViewData(data, clear = true)`, sets the
   * fold back to the note's saved state, so folding on the event loses that race. Folding straight after
   * `setViewData` always comes last. `setViewData` is public API; `clear` is true only when a note is
   * loaded, not when its text changes (1.15.1).
   */
  hookNoteLoads(): void {
    if (this.unhook) return;
    const proto = MarkdownView.prototype as unknown as { setViewData: SetViewData };
    const original = proto.setViewData;
    if (typeof original !== "function") return;
    const foldOnLoad = (view: MarkdownView) => this.foldOnLoad(view);
    let active = true;
    const wrapper: SetViewData = function (data, clear) {
      original.call(this, data, clear);
      if (active && clear) foldOnLoad(this);
    };
    proto.setViewData = wrapper;
    this.unhook = () => {
      active = false;
      // Put the original back unless another plugin wrapped ours since; then ours stays a pass-through.
      if (proto.setViewData === wrapper) proto.setViewData = original;
    };
    if (this.settings.foldOnOpen) for (const view of this.markdownViews()) this.fold(view);
  }

  private foldOnLoad(view: MarkdownView): void {
    if (this.settings.foldOnOpen) this.fold(view);
  }

  /** Without saving: Obsidian remembers the person's own folds, not ours. */
  private fold(view: MarkdownView): void {
    for (const editor of propertyEditors(view)) editor.setCollapse(true, false);
  }

  /** Add the switch where it is missing. */
  refresh(): void {
    if (!this.style) this.applyStyle();
    for (const view of this.markdownViews()) {
      for (const container of Array.from(view.containerEl.querySelectorAll<HTMLElement>(".metadata-container"))) {
        this.decorate(container);
      }
    }
  }

  private decorate(container: HTMLElement): void {
    let button = container.querySelector<HTMLButtonElement>(`:scope > .${SWITCH_CLASS}`);
    if (!button) {
      button = container.createEl("button", { cls: SWITCH_CLASS, attr: { type: "button" } });
      button.addEventListener("click", (evt) => {
        evt.stopPropagation();
        this.setShowAll(!this.showAll);
      });
    }
    // Centre it on the heading line, wherever the theme puts that line.
    const heading = container.querySelector<HTMLElement>(":scope > .metadata-properties-heading");
    if (heading && heading.offsetHeight) {
      button.style.top = `${heading.offsetTop}px`;
      button.style.height = `${heading.offsetHeight}px`;
    }
    const on = this.showAll;
    button.setText(on ? "Hide again" : "Show all");
    button.setAttr("aria-pressed", String(on));
    button.setAttr("aria-label", on ? "Hide the properties your rules hide" : "Show every property, including hidden ones");
  }

  detach(): void {
    this.unhook?.();
    this.unhook = null;
    this.style?.remove();
    this.style = null;
    document.body.removeClass(SHOW_ALL_CLASS);
    for (const root of [document, ...this.markdownViews().map((v) => v.containerEl)]) {
      for (const el of Array.from(root.querySelectorAll(`.${SWITCH_CLASS}`))) el.remove();
    }
  }
}
