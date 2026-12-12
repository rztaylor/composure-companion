import { MarkdownView, type Workspace } from "obsidian";

export const ACTION_ICON = "layout-template";
export const ACTION_TITLE = "Presentation";

/**
 * One header action per Markdown view, added with the public `ItemView.addAction`. Views are reused when
 * a leaf opens another note, so an action is added once per view object: on layout ready and whenever
 * the layout changes or a leaf becomes active (new tabs, splits, popouts, lazily loaded tabs). `detachAll`
 * removes them when the plugin unloads.
 */
export class ViewActions {
  private readonly actions = new WeakMap<MarkdownView, HTMLElement>();

  constructor(
    private readonly workspace: Workspace,
    private readonly onClick: (view: MarkdownView, el: HTMLElement) => void,
  ) {}

  private markdownViews(): MarkdownView[] {
    return this.workspace
      .getLeavesOfType("markdown")
      .map((leaf) => leaf.view)
      .filter((view): view is MarkdownView => view instanceof MarkdownView);
  }

  /** Add the action to every Markdown view that does not have it yet. Safe to call often. */
  attachAll(): void {
    for (const view of this.markdownViews()) {
      const existing = this.actions.get(view);
      if (existing && existing.isConnected) continue;
      const el = view.addAction(ACTION_ICON, ACTION_TITLE, () => this.onClick(view, el));
      el.addClass("composure-companion-action");
      this.actions.set(view, el);
    }
  }

  /** The action of a view, when it has one. */
  actionOf(view: MarkdownView): HTMLElement | undefined {
    return this.actions.get(view);
  }

  detachAll(): void {
    for (const view of this.markdownViews()) {
      this.actions.get(view)?.remove();
      this.actions.delete(view);
    }
  }
}
