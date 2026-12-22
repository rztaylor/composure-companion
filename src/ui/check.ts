import { Modal, Notice, Setting, type App, type Menu, type TFile } from "obsidian";
import { checkClasses, checkHint, hasFrontmatter, NOTHING_TO_FIX, type Check, type Finding } from "../core/check.ts";
import { repairAndNotify, YAML_MESSAGE } from "./write.ts";

/** What Obsidian's metadata cache says of the note's classes (only to show it; a repair re-reads the file). */
const cachedCheck = (app: App, file: TFile): Check => checkClasses(app.metadataCache.getFileCache(file)?.frontmatter);

/** "Check this note's Composure classes": the panel of what it finds, or a notice when there is nothing to fix. */
export async function checkNote(app: App, file: TFile): Promise<void> {
  const check = cachedCheck(app, file);
  if (!check.ok) {
    new Notice(check.reason, 8000);
    return;
  }
  if (check.findings.length > 0) {
    new CheckModal(app, file, check.findings).open();
    return;
  }
  // Obsidian has no frontmatter for a note whose YAML cannot be read; that is not a clean note.
  const unread = !app.metadataCache.getFileCache(file)?.frontmatter && hasFrontmatter(await app.vault.cachedRead(file));
  new Notice(unread ? YAML_MESSAGE : NOTHING_TO_FIX, unread ? 8000 : 2500);
}

/** For a note with a class that does nothing: a greyed line saying so, and an item that opens the check. */
export function addCheckItems(app: App, menu: Menu, file: TFile, section?: string): void {
  const hint = checkHint(cachedCheck(app, file));
  if (hint === null) return;
  menu.addItem((item) => {
    item.setTitle(hint).setIcon("info").setDisabled(true);
    if (section) item.setSection(section);
  });
  menu.addItem((item) => {
    item.setTitle("Check this note's classes…").setIcon("wrench").onClick(() => void checkNote(app, file));
    if (section) item.setSection(section);
  });
  if (!section) menu.addSeparator();
}

/**
 * Each problem with its fix and a switch, on to begin with. Nothing is written until Apply, which makes the fixes
 * switched on in one write to the note the check was run on. Cancel, Esc or a click outside writes nothing.
 */
class CheckModal extends Modal {
  private readonly chosen: Set<string>;

  constructor(
    app: App,
    private readonly file: TFile,
    private readonly findings: readonly Finding[],
  ) {
    super(app);
    this.chosen = new Set(findings.map((f) => f.id));
  }

  onOpen(): void {
    this.titleEl.setText("Check Composure classes");
    const { contentEl } = this;
    contentEl.createEl("p", { cls: "setting-item-description", text: `In ${this.file.basename}. Nothing is changed until you apply.` });
    const label = () => (this.chosen.size === 1 ? "Apply 1 fix" : `Apply ${this.chosen.size} fixes`);
    let refresh = () => {};
    for (const f of this.findings) {
      new Setting(contentEl)
        .setName(f.problem)
        .setDesc(`${f.fix}.`)
        .addToggle((t) => {
          t.toggleEl.setAttr("aria-label", f.fix);
          t.setValue(true).onChange((on) => {
            if (on) this.chosen.add(f.id);
            else this.chosen.delete(f.id);
            refresh();
          });
        });
    }
    new Setting(contentEl)
      .addButton((b) => b.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((b) => {
        refresh = () => void b.setButtonText(label()).setDisabled(this.chosen.size === 0);
        b.setCta().onClick(() => {
          this.close();
          void repairAndNotify(this.app, this.file, this.chosen);
        });
        refresh();
      });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
