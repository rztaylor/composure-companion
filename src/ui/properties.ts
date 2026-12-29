import { MarkdownView, type Workspace } from "obsidian";
import { needsNames, propertyStylesheet, type PropertySettings } from "../core/properties.ts";

export const SHOW_ALL_CLASS = "composure-properties-show-all";
const SWITCH_CLASS = "composure-properties-switch";
/** On the Properties block that holds the switch, so styles.css needs no `:has()`. */
const HOST_CLASS = "composure-properties-switch-host";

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

type SetViewData = (this: MarkdownView, data: string, clear: boolean) => void;

/** A stylesheet made in `doc`'s own window, as a document adopts no other; null where the browser has none (iOS before 16.4). */
function newSheet(doc: Document): CSSStyleSheet | null {
  const { CSSStyleSheet: Sheet } = doc.win as Window & { CSSStyleSheet: typeof CSSStyleSheet };
  try {
    return "adoptedStyleSheets" in doc ? new Sheet() : null;
  } catch {
    return null;
  }
}

/**
 * Applies the property rules to every Markdown view: a stylesheet generated from the rules, Show all as a
 * body class, a switch on each Properties heading line, and folding when a note opens. Display only: it
 * never writes to a note. `detach` removes everything it added.
 *
 * The stylesheet follows the person's settings, so it cannot be in styles.css; each window with a note adopts one
 * (`document.adoptedStyleSheets`), and no style element is added to the page.
 */
export class PropertyDisplay {
  /** The windows with a note, and the stylesheet each has adopted. */
  private readonly sheets = new Map<Document, CSSStyleSheet | null>();
  /**
   * The Properties blocks given a switch, by view. Reading View takes a block far from the view out of the DOM
   * and puts the same element back later, so on unload a query would miss its switch (CCP-42).
   */
  private readonly decorated = new WeakMap<MarkdownView, Set<HTMLElement>>();
  /** The vault's property names, kept only while a rule needs them. */
  private names: Set<string> | null = null;
  private on = false;
  private all = false;
  private unhook: (() => void) | null = null;

  constructor(
    private readonly workspace: Workspace,
    private settings: PropertySettings,
    private readonly vaultNames: () => Iterable<string>,
  ) {}

  update(settings: PropertySettings): void {
    this.settings = settings;
    this.on = true;
    this.names = needsNames(settings) ? (this.names ?? new Set(this.vaultNames())) : null;
    this.restyle();
    this.refresh();
  }

  /** Property names just read from a note: a new one may match a condition that CSS cannot test. */
  learnNames(names: readonly string[]): void {
    const known = this.names;
    if (!known || names.every((n) => known.has(n))) return;
    names.forEach((n) => known.add(n));
    this.restyle();
  }

  private stylesheet(): string {
    return propertyStylesheet(this.settings, [...(this.names ?? [])]);
  }

  private restyle(): void {
    const css = this.stylesheet();
    this.sheets.forEach((sheet) => sheet?.replaceSync(css));
  }

  get showAll(): boolean {
    return this.all;
  }

  setShowAll(on: boolean): void {
    this.all = on;
    for (const doc of this.sheets.keys()) doc.body.toggleClass(SHOW_ALL_CLASS, on);
    this.refresh();
  }

  /** Bring the windows up to date: a pop-out opened since gets the rules, and a closed one is forgotten. */
  private followWindows(): void {
    for (const doc of [...this.sheets.keys()]) if (!doc.defaultView) this.sheets.delete(doc);
    for (const { containerEl } of this.markdownViews()) {
      const { doc } = containerEl;
      if (this.sheets.has(doc)) continue;
      const sheet = newSheet(doc);
      sheet?.replaceSync(this.stylesheet());
      if (sheet) doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
      this.sheets.set(doc, sheet);
      doc.body.toggleClass(SHOW_ALL_CLASS, this.all);
    }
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

  /** Add the rules to new windows, and the switch where it is missing. */
  refresh(): void {
    if (!this.on) return;
    this.followWindows();
    for (const view of this.markdownViews()) {
      for (const container of Array.from(view.containerEl.querySelectorAll<HTMLElement>(".metadata-container"))) {
        this.decorate(container);
        const known = this.decorated.get(view) ?? new Set();
        this.decorated.set(view, known.add(container));
      }
    }
  }

  private decorate(container: HTMLElement): void {
    let button = container.querySelector<HTMLButtonElement>(`:scope > .${SWITCH_CLASS}`);
    if (!button) {
      button = container.createEl("button", { cls: SWITCH_CLASS, attr: { type: "button" } });
      container.addClass(HOST_CLASS);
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
    for (const view of this.markdownViews()) {
      for (const container of this.decorated.get(view) ?? []) {
        container.removeClass(HOST_CLASS);
        container.querySelector(`:scope > .${SWITCH_CLASS}`)?.remove();
      }
      this.decorated.delete(view);
    }
    this.sheets.forEach((sheet, doc) => {
      if (sheet) doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((s) => s !== sheet);
      doc.body.removeClass(SHOW_ALL_CLASS);
    });
    this.sheets.clear();
    this.on = false;
    this.all = false;
  }
}
