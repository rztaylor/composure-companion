import { Modal, Setting, type App, type MarkdownView, type TFile } from "obsidian";
import { TOGGLES, TOGGLE_CLASS, TOGGLE_INFO, toggleStateOf, type Toggle } from "../core/toggles.ts";
import { cachedCssClasses } from "./menu.ts";
import { ViewPreview } from "./preview.ts";

export const PANEL_CLASS = "composure-companion-panel";

/**
 * A switch per table style and for seamless embeds. Each switch previews on the note's view at once and
 * writes nothing; Done calls `save` with every switch, once. Anything else that closes the panel (Cancel,
 * Esc, a click outside, another note or tab becoming active) restores the view and writes nothing.
 */
export class TogglePanel extends Modal {
  private readonly preview: ViewPreview;
  private wanted: Record<Toggle, boolean>;
  private saving = false;
  private readonly refused: string | null;
  private unregister: () => void = () => {};

  constructor(
    app: App,
    private readonly view: MarkdownView,
    private readonly file: TFile,
    private readonly save: (file: TFile, wanted: Record<Toggle, boolean>) => void,
  ) {
    super(app);
    this.preview = new ViewPreview(view);
    const state = toggleStateOf(cachedCssClasses(app, file));
    this.wanted = state.ok ? { ...state.on } : (Object.fromEntries(TOGGLES.map((t) => [t, false])) as Record<Toggle, boolean>);
    this.refused = state.ok ? null : state.reason;
  }

  onOpen(): void {
    this.containerEl.addClass(PANEL_CLASS);
    this.titleEl.setText("Tables and embeds");
    const { contentEl } = this;
    if (this.refused) {
      contentEl.createEl("p", { text: this.refused });
      new Setting(contentEl).addButton((b) => b.setButtonText("Close").onClick(() => this.close()));
      return;
    }
    for (const group of ["Tables", "Embeds"] as const) {
      new Setting(contentEl).setName(group).setHeading();
      for (const t of TOGGLES.filter((t) => TOGGLE_INFO[t].group === group)) {
        new Setting(contentEl)
          .setName(TOGGLE_INFO[t].label)
          .setDesc(TOGGLE_INFO[t].description)
          .addToggle((toggle) =>
            toggle.setValue(this.wanted[t]).onChange((on) => {
              this.wanted[t] = on;
              this.preview.set(TOGGLE_CLASS[t], on);
            }),
          );
      }
    }
    const buttons = contentEl.createDiv({ cls: `${PANEL_CLASS}-buttons` });
    buttons.createEl("button", { text: "Cancel" }).addEventListener("click", () => this.close());
    const done = buttons.createEl("button", { text: "Done", cls: "mod-cta" });
    done.addEventListener("click", () => {
      this.saving = true;
      this.close();
    });

    // The preview belongs to this note in this view: leaving it cancels.
    const cancel = () => this.close();
    const ws = this.app.workspace;
    const cache = this.app.metadataCache;
    const wsRefs = [
      ws.on("active-leaf-change", (leaf) => {
        if (leaf?.view !== this.view) cancel();
      }),
      ws.on("file-open", (f) => {
        if (f !== this.file) cancel();
      }),
      ws.on("layout-change", () => this.preview.reapply()),
    ];
    const cacheRef = cache.on("changed", (f) => {
      if (f === this.file) window.setTimeout(() => this.preview.reapply(), 0);
    });
    this.unregister = () => {
      wsRefs.forEach((r) => ws.offref(r));
      cache.offref(cacheRef);
    };
  }

  onClose(): void {
    this.unregister();
    // Put the view back first: once the write lands, Obsidian applies the note's real classes.
    this.preview.restore();
    this.contentEl.empty();
    if (this.saving) this.save(this.file, { ...this.wanted });
  }
}
