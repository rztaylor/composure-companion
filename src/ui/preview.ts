import type { MarkdownView } from "obsidian";

/**
 * Shows classes on a note's view without writing them: the panel's preview. Obsidian puts a note's
 * `cssclasses` on the leaf's own `.markdown-source-view` (editing) and `.markdown-preview-view` (reading),
 * so the theme's selectors match there; nested embeds and hover previews are left alone.
 *
 * Each element's own state of each class is recorded the first time the preview touches it and put back
 * by `restore`. `reapply` is called after Obsidian re-renders (mode switch, metadata change), which may
 * set the note's real classes again.
 */
export class ViewPreview {
  private readonly original = new Map<HTMLElement, Map<string, boolean>>();
  private wanted = new Map<string, boolean>();

  constructor(private readonly view: MarkdownView) {}

  private roots(): HTMLElement[] {
    const c = this.view.containerEl;
    return [
      c.querySelector<HTMLElement>(":scope > .view-content > .markdown-source-view"),
      c.querySelector<HTMLElement>(":scope > .view-content > .markdown-reading-view > .markdown-preview-view"),
    ].filter((el): el is HTMLElement => el !== null);
  }

  /** Show `cls` as present or absent on the view. */
  set(cls: string, on: boolean): void {
    this.wanted.set(cls, on);
    this.reapply();
  }

  reapply(): void {
    for (const el of this.roots()) {
      let saved = this.original.get(el);
      if (!saved) {
        saved = new Map();
        this.original.set(el, saved);
      }
      for (const [cls, on] of this.wanted) {
        if (!saved.has(cls)) saved.set(cls, el.classList.contains(cls));
        el.classList.toggle(cls, on);
      }
    }
  }

  /** Put every touched element back as it was. Safe to call twice. */
  restore(): void {
    for (const [el, saved] of this.original) {
      for (const [cls, had] of saved) el.classList.toggle(cls, had);
    }
    this.original.clear();
    this.wanted.clear();
  }
}
