import type { App, Menu, TFile } from "obsidian";
import { menuState } from "../core/menu.ts";
import type { Choice, Preset } from "../core/presets.ts";

/** The note's `cssclasses` as Obsidian's metadata cache has it (only to show state; writes re-read the file). */
export const cachedCssClasses = (app: App, file: TFile): unknown =>
  app.metadataCache.getFileCache(file)?.frontmatter?.cssclasses as unknown;

/**
 * Add the presentation choices for `file` to a menu. `file` is captured now: the choice writes to this
 * note even if another note is active by the time it is picked.
 */
export function addPresentationItems(
  app: App,
  menu: Menu,
  file: TFile,
  vaultDefault: Preset | null,
  choose: (file: TFile, choice: Choice) => void,
  section?: string,
): void {
  const state = menuState(cachedCssClasses(app, file), vaultDefault);
  for (const note of state.notes) {
    menu.addItem((item) => {
      item.setTitle(note).setIcon("info").setDisabled(true);
      if (section) item.setSection(section);
    });
  }
  if (state.notes.length && !section) menu.addSeparator();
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
