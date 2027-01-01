import { Modal, Setting, type App, type MarkdownView, type TFile } from "obsidian";
import { menuStateIn } from "../core/menu.ts";
import { layoutDefaultText, layoutPreview, PANEL_INTRO, PANEL_TOGGLES, SETTINGS_PLACE, type NoteOptions } from "../core/noteOptions.ts";
import { PRESENTATION, PROPERTIES, type PropertiesLayout } from "../core/presets.ts";
import type { ThemeValues } from "../core/themeSettings.ts";
import { previewClasses, TOGGLES, TOGGLE_INFO, toggleStateOf, vaultOf, type Toggle, type ToggleState } from "../core/toggles.ts";
import { cachedCssClasses } from "./menu.ts";
import { ViewPreview } from "./preview.ts";

export const PANEL_CLASS = "composure-companion-panel";

/** Opens the plugin's settings page, or null where it can't: `app.setting` is not public API, so it is guarded. */
function settingsOpener(app: App): (() => void) | null {
  const { setting } = app as unknown as { setting?: { open?: () => void; openTabById?: (id: string) => unknown } };
  if (typeof setting?.open !== "function" || typeof setting.openTabById !== "function") return null;
  return () => {
    setting.open?.();
    setting.openTabById?.("composure-companion");
  };
}

/**
 * Note options: the note's Properties layout, and a switch per table style and for seamless embeds. Each starts from
 * what the note has: its own classes and what the settings give its note style. Each choice previews on the note's
 * view at once and writes nothing; Done calls `save` with all of them, once. Anything else that closes the panel (Cancel,
 * Esc, a click outside, another note or tab becoming active) restores the view and writes nothing.
 */
export class NoteOptionsPanel extends Modal {
  private readonly preview: ViewPreview;
  private wanted: Record<Toggle, boolean>;
  /** The Properties layout, once one is chosen here. */
  private layout: PropertiesLayout | null = null;
  private saving = false;
  private readonly state: ToggleState;
  private unregister: () => void = () => {};

  constructor(
    app: App,
    private readonly view: MarkdownView,
    private readonly file: TFile,
    private readonly themeValues: ThemeValues,
    private readonly save: (file: TFile, wanted: NoteOptions) => void,
  ) {
    super(app);
    this.preview = new ViewPreview(view);
    const state = toggleStateOf(cachedCssClasses(app, file), vaultOf(themeValues));
    this.state = state;
    this.wanted = state.ok ? { ...state.on } : (Object.fromEntries(TOGGLES.map((t) => [t, false])) as Record<Toggle, boolean>);
  }

  onOpen(): void {
    this.containerEl.addClass(PANEL_CLASS);
    this.titleEl.setText("Note options");
    const { contentEl, state } = this;
    if (!state.ok) {
      contentEl.createEl("p", { text: state.reason });
      new Setting(contentEl).addButton((b) => b.setButtonText("Close").onClick(() => this.close()));
      return;
    }
    this.addIntro();
    this.addLayout();
    for (const group of ["Tables", "Embeds"] as const) {
      new Setting(contentEl).setName(group).setHeading();
      for (const toggles of PANEL_TOGGLES[group]) {
        const set = contentEl.createDiv({ cls: `${PANEL_CLASS}-set` });
        for (const t of toggles) {
          new Setting(set)
            .setName(TOGGLE_INFO[t].label)
            .setDesc(TOGGLE_INFO[t].description + (state.vault.includes(t) ? ` On for all ${PRESENTATION.label[state.style]} notes.` : ""))
            .addToggle((toggle) =>
              toggle.setValue(this.wanted[t]).onChange((on) => {
                this.wanted[t] = on;
                for (const [cls, shown] of previewClasses(group, this.wanted)) this.preview.set(cls, shown);
              }),
            );
        }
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

  /**
   * What the panel changes, and the way to what it doesn't. Following the link closes the panel as Cancel does: it
   * starts from the settings, so it would be out of date once they change.
   */
  private addIntro(): void {
    const intro = this.contentEl.createEl("p", { cls: `setting-item-description ${PANEL_CLASS}-intro`, text: PANEL_INTRO });
    const open = settingsOpener(this.app);
    if (open) {
      intro.createEl("a", { text: SETTINGS_PLACE, href: "#" }).addEventListener("click", (e) => {
        e.preventDefault();
        this.close();
        open();
      });
    } else intro.appendText(SETTINGS_PLACE);
    intro.appendText(".");
  }

  /** The Properties layout, as radio buttons: the order of the panel follows the page, so it comes first. */
  private addLayout(): void {
    const state = menuStateIn(PROPERTIES, cachedCssClasses(this.app, this.file), PROPERTIES.themeDefault);
    new Setting(this.contentEl).setName(PROPERTIES.name).setHeading();
    const row = new Setting(this.contentEl)
      .setName("Layout")
      .setDesc([layoutDefaultText(this.themeValues), "Seen when unfolded.", ...state.notes.map((n) => `${n}.`)].filter(Boolean).join(" "));
    row.settingEl.addClass(`${PANEL_CLASS}-layout`);
    row.controlEl.setAttrs({ role: "radiogroup", "aria-label": "Properties layout" });
    for (const { choice, checked } of state.entries) {
      const label = row.controlEl.createEl("label");
      const radio = label.createEl("input", { type: "radio", value: choice, attr: { name: `${PANEL_CLASS}-layout` } });
      radio.checked = checked;
      // Obsidian focuses the first control of a dialog once it is open; the keyboard should start at the one chosen.
      if (checked) window.setTimeout(() => radio.focus(), 0);
      label.appendText(PROPERTIES.label[choice]);
      radio.addEventListener("change", () => {
        this.layout = choice;
        for (const [cls, shown] of layoutPreview(choice)) this.preview.set(cls, shown);
      });
    }
  }

  onClose(): void {
    this.unregister();
    // Put the view back first: once the write lands, Obsidian applies the note's real classes.
    this.preview.restore();
    this.contentEl.empty();
    if (this.saving) this.save(this.file, { toggles: { ...this.wanted }, layout: this.layout });
  }
}
