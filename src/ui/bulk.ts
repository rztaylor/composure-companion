import { Modal, Notice, Setting, TFile, type App, type TAbstractFile } from "obsidian";
import { bulkConfirmText, bulkNoticeText, summarizeBulk, type BulkOutcome } from "../core/bulk.ts";
import type { Family } from "../core/presets.ts";
import { cachedCssClasses } from "./menu.ts";
import { writeChoice } from "./write.ts";

const README_WRITES = "https://github.com/rztaylor/composure-companion#what-obsidians-serializer-may-change";

const isNote = (f: TAbstractFile): f is TFile => f instanceof TFile && f.extension === "md";

/** Asks before writing; resolves true only when the person confirms. */
class ConfirmBulk extends Modal {
  private confirmed = false;

  constructor(app: App, private readonly text: string, private readonly canApply: boolean, private readonly done: (ok: boolean) => void) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText("Several notes");
    this.contentEl.createEl("p", { text: this.text });
    if (this.canApply) {
      const p = this.contentEl.createEl("p", { cls: "setting-item-description" });
      p.appendText("Obsidian may tidy a note's properties the first time it writes them (quotes, comments, number formats). ");
      p.createEl("a", { text: "What it writes", href: README_WRITES });
    }
    const s = new Setting(this.contentEl);
    s.addButton((b) => b.setButtonText(this.canApply ? "Cancel" : "Close").onClick(() => this.close()));
    if (this.canApply) {
      s.addButton((b) =>
        b.setButtonText("Change notes").setCta().onClick(() => {
          this.confirmed = true;
          this.close();
        }),
      );
    }
  }

  onClose(): void {
    this.contentEl.empty();
    this.done(this.confirmed);
  }
}

/**
 * Set `choice` on every Markdown note in `files`, after a confirmation that counts what will change.
 * Each note goes through `writeChoice` exactly as a single-note choice, one after another; one failure does
 * not stop the rest. Folders and other files are skipped and counted.
 */
export async function chooseForSeveral<K extends string>(app: App, fam: Family<K>, files: readonly TAbstractFile[], choice: K): Promise<void> {
  const notes = files.filter(isNote);
  const skipped = files.length - notes.length;
  const summary = summarizeBulk(fam, notes.map((f) => cachedCssClasses(app, f)), choice);
  const text = bulkConfirmText(fam, choice, summary, skipped);
  const ok = await new Promise<boolean>((resolve) => new ConfirmBulk(app, text, summary.change > 0, resolve).open());
  if (!ok) return;

  const outcome: BulkOutcome = { changed: 0, already: 0, refused: 0, failed: 0, skipped };
  for (const file of notes) {
    const result = await writeChoice(app, fam, file, choice);
    if (result.kind === "done") {
      if (result.plan.kind === "write") outcome.changed++;
      else if (result.plan.kind === "noop") outcome.already++;
      else outcome.refused++;
    } else if (result.kind === "yaml") outcome.refused++;
    else outcome.failed++;
  }
  new Notice(bulkNoticeText(fam, choice, outcome), outcome.failed || outcome.refused ? 8000 : 4000);
}
