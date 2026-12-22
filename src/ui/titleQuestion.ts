import { Modal, Setting, type App } from "obsidian";
import { TITLE_ANSWERS } from "../core/titleQuestion.ts";

/** Whether Obsidian shows the file name above notes. `getConfig` is not public API; without it, assume it does. */
function inlineTitleShown(app: App): boolean {
  const vault = app.vault as unknown as { getConfig?: (key: string) => unknown };
  return typeof vault.getConfig !== "function" || vault.getConfig("showInlineTitle") !== false;
}

/**
 * Asks how the person titles their notes. `answer` gets the Page title value they chose; `closed` is called however
 * the dialog closes. It changes no note and no Obsidian option.
 */
export class TitleQuestionModal extends Modal {
  constructor(
    app: App,
    private readonly answer: (value: string) => void,
    private readonly closed: () => void,
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText("Where do your notes get their title?");
    const { contentEl } = this;
    contentEl.createEl("p", { text: "Composure can suit either habit. Your notes are not changed." });
    for (const a of TITLE_ANSWERS) {
      new Setting(contentEl)
        .setName(a.name)
        .setDesc(a.description)
        .addButton((b) =>
          b.setButtonText(a.button).onClick(() => {
            this.answer(a.value);
            this.close();
          }),
        );
    }
    const later = "You can change this at any time: Settings, Composure Companion, Page title.";
    const hidden = "Obsidian's Show inline title is off, so the file name is not shown above notes at the moment.";
    contentEl.createEl("p", { cls: "setting-item-description", text: inlineTitleShown(this.app) ? later : `${later} ${hidden}` });
  }

  onClose(): void {
    this.contentEl.empty();
    this.closed();
  }
}
