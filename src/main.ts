import { MarkdownView, Menu, Plugin, TFile } from "obsidian";
import { normalizePropertySettings, type PropertySettings } from "./core/properties.ts";
import { PRESENTATION, WIDTH, type Family } from "./core/presets.ts";
import { readVaultDefault, readWidthDefault } from "./ui/env.ts";
import { addFamilyItems } from "./ui/menu.ts";
import { PropertyDisplay } from "./ui/properties.ts";
import { PropertiesSettingTab } from "./ui/settings.ts";
import { ViewActions } from "./ui/viewActions.ts";
import { chooseAndNotify } from "./ui/write.ts";

const isMarkdown = (file: unknown): file is TFile => file instanceof TFile && file.extension === "md";

/**
 * Composure Companion: picks a note's Composure presentation and width by editing its `cssclasses`.
 * The rules are in `core/`; this class only wires them into Obsidian. It writes nothing on load or when a
 * note is opened: every write starts from an explicit choice, for the note captured when the menu opened.
 * The Properties display rules only change what is shown; they never write to a note.
 */
export default class ComposureCompanionPlugin extends Plugin {
  private viewActions?: ViewActions;
  private propertySettings: PropertySettings = normalizePropertySettings(undefined);
  private propertyDisplay?: PropertyDisplay;

  async onload(): Promise<void> {
    const data = (await this.loadData()) as { properties?: unknown } | null;
    this.propertySettings = normalizePropertySettings(data?.properties);
    this.addChoiceCommands(PRESENTATION, "", readVaultDefault, (label) => `Use ${label} presentation`);
    this.addChoiceCommands(WIDTH, "width-", readWidthDefault, (label, choice) =>
      choice === "default" ? "Use default width" : `Set width: ${label}`,
    );
    this.addChooseCommand();
    this.setUpProperties();

    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!isMarkdown(file)) return;
        this.addAllItems(menu, file, "composure-companion");
      }),
    );

    const actions = new ViewActions(this.app.workspace, (view, el) => {
      if (isMarkdown(view.file)) this.openMenuAt(view.file, el);
    });
    this.viewActions = actions;
    this.register(() => actions.detachAll());
    this.app.workspace.onLayoutReady(() => {
      actions.attachAll();
      this.registerEvent(this.app.workspace.on("layout-change", () => actions.attachAll()));
      this.registerEvent(this.app.workspace.on("active-leaf-change", () => actions.attachAll()));
    });
  }

  private setUpProperties(): void {
    const display = new PropertyDisplay(this.app.workspace, this.propertySettings);
    this.propertyDisplay = display;
    this.register(() => display.detach());
    // After Obsidian has drawn the note (its Properties editor is filled in after the open event).
    const refreshSoon = () => window.setTimeout(() => display.refresh(), 0);
    this.app.workspace.onLayoutReady(() => {
      display.update(this.propertySettings);
      this.registerEvent(this.app.workspace.on("file-open", refreshSoon));
      this.registerEvent(this.app.workspace.on("layout-change", refreshSoon));
      this.registerEvent(this.app.workspace.on("active-leaf-change", refreshSoon));
      this.registerEvent(this.app.metadataCache.on("changed", refreshSoon));
    });
    this.addCommand({
      id: "toggle-hidden-properties",
      name: "Show or hide hidden properties",
      callback: () => display.setShowAll(!display.showAll),
    });
    this.addSettingTab(
      new PropertiesSettingTab(
        this.app,
        this,
        () => this.propertySettings,
        async (next) => {
          this.propertySettings = next;
          await this.saveData({ properties: next });
          display.update(next);
        },
      ),
    );
  }

  /**
   * "Use default presentation", "Use Technical presentation", …, and "Use default width", "Set width:
   * Standard", … Command ids stay as released for presentations (`use-default`, `use-technical`); widths are
   * `use-width-default`, `use-width-standard` and so on.
   */
  private addChoiceCommands<K extends string>(
    fam: Family<K>,
    idPrefix: string,
    readDefault: () => K | null,
    nameOf: (label: string, choice: K | "default") => string,
  ): void {
    const choices: Array<K | "default"> = ["default", ...fam.keys];
    for (const choice of choices) {
      const label = choice === "default" ? "default" : fam.label[choice];
      this.addCommand({
        id: `use-${idPrefix}${choice}`,
        name: nameOf(label, choice),
        checkCallback: (checking) => {
          const file = this.activeMarkdownFile();
          if (!file) return false;
          if (!checking) void chooseAndNotify(this.app, fam, file, choice, readDefault());
          return true;
        },
      });
    }
  }

  private addChooseCommand(): void {
    this.addCommand({
      id: "choose",
      name: "Choose presentation and width…",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        const file = view?.file;
        if (!view || !isMarkdown(file)) return false;
        if (!checking) this.openMenuAt(file, this.viewActions?.actionOf(view) ?? view.contentEl);
        return true;
      },
    });
  }

  private activeMarkdownFile(): TFile | null {
    const file = this.app.workspace.getActiveViewOfType(MarkdownView)?.file;
    return isMarkdown(file) ? file : null;
  }

  /** Open the choices for `file` under `anchor`. The file is captured here, not looked up again later. */
  private openMenuAt(file: TFile, anchor: HTMLElement): void {
    const menu = new Menu();
    this.addAllItems(menu, file);
    const rect = anchor.getBoundingClientRect();
    if (anchor.hasClass("composure-companion-action")) {
      menu.showAtPosition({ x: rect.right, y: rect.bottom, left: true }, anchor.doc);
    } else {
      menu.showAtPosition({ x: rect.left + rect.width / 2, y: rect.top + 40 }, anchor.doc);
    }
  }

  /** The presentation choices, then the width choices, for `file`. */
  private addAllItems(menu: Menu, file: TFile, section?: string): void {
    const shown = new Set<string>();
    const choose = <K extends string>(fam: Family<K>, readDefault: () => K | null) => (f: TFile, c: K | "default") =>
      void chooseAndNotify(this.app, fam, f, c, readDefault());
    addFamilyItems(this.app, menu, PRESENTATION, file, readVaultDefault(), choose(PRESENTATION, readVaultDefault), section, shown);
    if (!section) menu.addSeparator();
    addFamilyItems(this.app, menu, WIDTH, file, readWidthDefault(), choose(WIDTH, readWidthDefault), section, shown);
  }
}
