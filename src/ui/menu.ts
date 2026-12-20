import type { App, Menu, TFile } from "obsidian";
import { menuStateIn } from "../core/menu.ts";
import type { Family } from "../core/presets.ts";

/** The note's `cssclasses` as Obsidian's metadata cache has it (only to show state; writes re-read the file). */
export const cachedCssClasses = (app: App, file: TFile): unknown =>
  app.metadataCache.getFileCache(file)?.frontmatter?.cssclasses as unknown;

/**
 * Add one family's choices (note style, width or Properties layout) for `file` to a menu, under a label with the family's
 * name (left out in a button's own menu). `file` is captured now: the choice writes to this note even if another note is active by the time
 * it is picked. `shownNotes` collects the notes already shown, so a note about the whole `cssclasses`
 * value appears once in a menu that holds several families.
 */
export function addFamilyItems<K extends string>(
  app: App,
  menu: Menu,
  fam: Family<K>,
  file: TFile,
  fallback: K,
  choose: (file: TFile, choice: K) => void,
  section?: string,
  shownNotes: Set<string> = new Set(),
  label = true,
): void {
  const state = menuStateIn(fam, cachedCssClasses(app, file), fallback);
  if (label) {
    menu.addItem((item) => {
      item.setTitle(fam.name).setIsLabel(true);
      if (section) item.setSection(section);
    });
  }
  const notes = state.notes.filter((n) => !shownNotes.has(n));
  for (const note of notes) {
    shownNotes.add(note);
    menu.addItem((item) => {
      item.setTitle(note).setIcon("info").setDisabled(true);
      if (section) item.setSection(section);
    });
  }

  for (const entry of state.entries) {
    menu.addItem((item) => {
      item
        .setTitle(entry.title)
        .setChecked(entry.checked)
        .setDisabled(entry.disabled)
        .onClick(() => choose(file, entry.choice));
      if (section) item.setSection(section);
    });
  }
}
