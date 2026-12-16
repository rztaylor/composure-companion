import { Modal, Setting, type App, type MarkdownView, type TFile } from "obsidian";
import { TOGGLES, TOGGLE_CLASS, TOGGLE_INFO, toggleStateOf, type Toggle } from "../core/toggles.ts";
import { cachedCssClasses } from "./menu.ts";
import { ViewPreview } from "./preview.ts";

export const PANEL_CLASS = "composure-companion-panel";

/**
 * The panel's look: docked at the right edge with no dimmed backdrop, so the note stays visible as the
 * preview; a bottom sheet on phones. Added while the panel is open, in the panel's own window.
 */
export const PANEL_CSS = `
.modal-container.${PANEL_CLASS} .modal-bg { opacity: 0 !important; }
.modal-container.${PANEL_CLASS} { justify-content: flex-end; align-items: flex-start; }
.modal-container.${PANEL_CLASS} .modal {
  width: 320px; max-width: calc(100vw - 24px); max-height: calc(100vh - 120px);
  margin: 88px 12px 0 0; overflow-y: auto; box-shadow: var(--shadow-l);
}
.modal-container.${PANEL_CLASS} .setting-item { padding: 0.5em 0; }
.modal-container.${PANEL_CLASS} .${PANEL_CLASS}-buttons {
  display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; padding: 12px 0;
  position: sticky; bottom: calc(-1 * var(--size-4-4, 16px)); background: var(--modal-background);
  border-top: 1px solid var(--background-modifier-border);
}
.is-phone .modal-container.${PANEL_CLASS} { align-items: flex-end; }
.is-phone .modal-container.${PANEL_CLASS} .modal {
  width: 100vw; max-width: 100vw; max-height: 50vh; margin: 0; border-radius: var(--radius-l) var(--radius-l) 0 0;
}
`;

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
  private removeStyle: () => void = () => {};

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
    const style = this.containerEl.doc.head.createEl("style", { text: PANEL_CSS });
    this.removeStyle = () => style.remove();
    this.setTitle("Tables and embeds");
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
    this.removeStyle();
    // Put the view back first: once the write lands, Obsidian applies the note's real classes.
    this.preview.restore();
    this.contentEl.empty();
    if (this.saving) this.save(this.file, { ...this.wanted });
  }
}
