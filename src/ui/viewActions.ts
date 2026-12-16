import { MarkdownView, type Workspace } from "obsidian";

/** A header button: its Lucide icon (bundled with Obsidian), its plain name, and the class that marks it. */
export interface ActionSpec<Id extends string> {
  id: Id;
  icon: string;
  title: string;
}

export const ACTION_CLASS = "composure-companion-action";

/**
 * Header buttons on every Markdown view, added with the public `ItemView.addAction`. Views are reused when a
 * leaf opens another note, so the buttons are added once per view object: on layout ready and whenever the
 * layout changes or a leaf becomes active (new tabs, splits, popouts, lazily loaded tabs). `detachAll`
 * removes them when the plugin unloads.
 *
 * `addAction` puts each new button first, so the specs are added in reverse to show them in the given
 * order. `labelOf` gives each button's tooltip and accessible label; it is asked again on `refreshLabels`
 * and when the pointer or keyboard focus reaches the button, so it follows the note and the vault default.
 */
export class ViewActions<Id extends string> {
  private readonly actions = new WeakMap<MarkdownView, Map<Id, HTMLElement>>();

  constructor(
    private readonly workspace: Workspace,
    private readonly specs: readonly ActionSpec<Id>[],
    private readonly onClick: (view: MarkdownView, id: Id, el: HTMLElement) => void,
    private readonly labelOf: (view: MarkdownView, id: Id) => string,
  ) {}

  private markdownViews(): MarkdownView[] {
    return this.workspace
      .getLeavesOfType("markdown")
      .map((leaf) => leaf.view)
      .filter((view): view is MarkdownView => view instanceof MarkdownView);
  }

  /** Add the buttons to every Markdown view that does not have them yet. Safe to call often. */
  attachAll(): void {
    for (const view of this.markdownViews()) {
      const existing = this.actions.get(view);
      if (existing && [...existing.values()].every((el) => el.isConnected)) {
        this.label(view, existing);
        continue;
      }
      existing?.forEach((el) => el.remove());
      const els = new Map<Id, HTMLElement>();
      for (const spec of [...this.specs].reverse()) {
        const el = view.addAction(spec.icon, spec.title, () => this.onClick(view, spec.id, el));
        el.addClass(ACTION_CLASS, `${ACTION_CLASS}-${spec.id}`);
        const relabel = () => this.labelOne(view, spec.id, el);
        el.addEventListener("mouseenter", relabel);
        el.addEventListener("focus", relabel);
        els.set(spec.id, el);
      }
      this.actions.set(view, els);
      this.label(view, els);
    }
  }

  /** Bring every tooltip up to date (after a note opens or its properties change). */
  refreshLabels(): void {
    for (const view of this.markdownViews()) {
      const els = this.actions.get(view);
      if (els) this.label(view, els);
    }
  }

  private label(view: MarkdownView, els: Map<Id, HTMLElement>): void {
    els.forEach((el, id) => this.labelOne(view, id, el));
  }

  private labelOne(view: MarkdownView, id: Id, el: HTMLElement): void {
    const text = this.labelOf(view, id);
    if (el.getAttribute("aria-label") !== text) el.setAttribute("aria-label", text);
  }

  /** A view's button, when it has one. */
  actionOf(view: MarkdownView, id: Id): HTMLElement | undefined {
    return this.actions.get(view)?.get(id);
  }

  detachAll(): void {
    for (const view of this.markdownViews()) {
      this.actions.get(view)?.forEach((el) => el.remove());
      this.actions.delete(view);
    }
  }
}
