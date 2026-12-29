import type { Extension } from "@codemirror/state";
import { MarkdownView, Menu, Notice, Plugin, requireApiVersion, TFile, type CachedMetadata } from "obsidian";
import { INSERT_KINDS, INSERT_LABEL } from "./core/insert.ts";
import { tooltipIn } from "./core/menu.ts";
import { normalizePropertySettings, type PropertySettings } from "./core/properties.ts";
import { PRESENTATION_BY_DEFAULT, PROPERTIES, WIDTH, type Family, type Preset, type PropertiesLayout, type Width } from "./core/presets.ts";
import { defaultStyleOf, normalizeThemeValues, settingById, withValue, type ContractSetting, type ThemeValues } from "./core/themeSettings.ts";
import { shouldAskTitle, TITLE_SETTING } from "./core/titleQuestion.ts";
import { vaultOf } from "./core/toggles.ts";
import { readWidthDefault } from "./ui/env.ts";
import { addBlockItems, addImageItems, BlockOptionsModal, optionsAt } from "./ui/blocks.ts";
import { livePreviewButtons } from "./ui/blockButtons.ts";
import { chooseForSeveral } from "./ui/bulk.ts";
import { addCheckItems, checkNote } from "./ui/check.ts";
import { addInsertItems, chooseInsert, insertable } from "./ui/insert.ts";
import { addFamilyItems, cachedCssClasses } from "./ui/menu.ts";
import { PropertyDisplay } from "./ui/properties.ts";
import { CompanionSettingTab } from "./ui/settings.ts";
import { composureActive, ThemeBody } from "./ui/themeBody.ts";
import { TogglePanel } from "./ui/panel.ts";
import { TitleQuestionModal } from "./ui/titleQuestion.ts";
import { ACTION_CLASS, ViewActions, type ActionSpec } from "./ui/viewActions.ts";
import { chooseAndNotify, togglesAndNotify } from "./ui/write.ts";

const isMarkdown = (file: unknown): file is TFile => file instanceof TFile && file.extension === "md";

type ButtonId = "style" | "width";

/**
 * A family as the menus and commands use it: its classes, and the choice a note without one of them follows
 * (`fallback`, read only to tick the menus and name tooltips and notices; writes never depend on it).
 */
interface Picker<K extends string> {
  readonly fam: Family<K>;
  readonly fallback: (file: TFile) => K;
}

/** A family whose notes without a class follow the family's own default, the same for every note. */
const fixedPicker = <K extends string>(fam: Family<K>): Picker<K> => ({ fam, fallback: () => fam.themeDefault });

/** The two header buttons, left to right. */
const BUTTONS: readonly ActionSpec<ButtonId>[] = [
  { id: "style", icon: "swatch-book", title: "Style" },
  { id: "width", icon: "unfold-horizontal", title: "Width" },
];

/**
 * Composure Companion: picks a note's Composure note style, width and Properties layout by editing its `cssclasses`.
 * The rules are in `core/`; this class only wires them into Obsidian. It writes nothing on load or when a
 * note is opened: every write starts from an explicit choice, for the note captured when the menu opened.
 * The Properties display rules only change what is shown; they never write to a note.
 *
 * It is switched on only while Composure is the active theme (CCP-30). With another theme it stays loaded but does
 * nothing: no buttons, menu items, commands or Properties display; only its settings page remains.
 */
export default class ComposureCompanionPlugin extends Plugin {
  private viewActions?: ViewActions<ButtonId>;
  private propertySettings: PropertySettings = normalizePropertySettings(undefined);
  private propertyDisplay?: PropertyDisplay;
  /** The Composure theme's settings (CCP-25): only values changed from the theme's defaults. */
  private themeValues: ThemeValues = {};
  private themeBody?: ThemeBody;
  /** Whether the question about note titles has been asked (CCP-30). */
  private titleAsked = false;
  /** Whether Composure is the active theme, so the plugin does its work. */
  private on = false;
  /** The editor extension for the block buttons: emptied and refilled in place, as `registerEditorExtension` expects. */
  private readonly blockButtons: Extension[] = [];

  async onload(): Promise<void> {
    // A `blockButtons` value saved before CCP-35 is ignored: the style buttons are always shown.
    const data = (await this.loadData()) as { properties?: unknown; theme?: unknown; titleAsked?: unknown } | null;
    this.propertySettings = normalizePropertySettings(data?.properties);
    this.themeValues = normalizeThemeValues(data?.theme);
    this.titleAsked = data?.titleAsked === true;
    this.setUpThemeSettings();
    this.addChoiceCommands(this.style, "", (label, choice) => (choice === "default" ? "Use the default note style" : `Set note style: ${label}`), true);
    this.addChoiceCommands(
      this.width,
      "width-",
      (label, choice) => (choice === "default" ? "Use the note style's default width" : `Set width: ${label}`),
      true,
    );
    this.addChoiceCommands(this.properties, "properties-", (label) => `Set Properties layout: ${label}`);
    this.addChooseCommand();
    this.addCommand({
      id: "choose-tables-embeds",
      name: "Choose table styles and embeds…",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        const file = view?.file;
        if (!this.on || !view || !isMarkdown(file)) return false;
        if (!checking) this.openPanel(view, file);
        return true;
      },
    });
    this.addCommand({
      id: "check-classes",
      name: "Check this note's Composure classes",
      checkCallback: (checking) => {
        const file = this.activeMarkdownFile();
        if (!file) return false;
        if (!checking) void checkNote(this.app, file);
        return true;
      },
    });
    this.setUpProperties();

    // Options typed into the note's text, for the callout or image under the cursor.
    this.addCommand({
      id: "style-block",
      name: "Style this block…",
      editorCheckCallback: (checking, editor) => {
        const options = this.on ? optionsAt(editor) : [];
        if (options.length === 0) return false;
        if (!checking) new BlockOptionsModal(this.app, editor, options).open();
        return true;
      },
    });
    // New blocks at the cursor: "Insert featured quote", …
    for (const kind of INSERT_KINDS) {
      this.addCommand({
        id: `insert-${kind}`,
        name: `Insert ${INSERT_LABEL[kind].toLowerCase()}`,
        editorCheckCallback: (checking, editor) => {
          if (!this.on || !insertable(editor)) return false;
          if (!checking) chooseInsert(this.app, editor, kind);
          return true;
        },
      });
    }
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor) => {
        if (!this.on) return;
        addBlockItems(menu, editor, "composure-companion");
        addInsertItems(this.app, menu, editor, "composure-companion-insert");
      }),
    );
    this.setUpBlockButtons();
    // An image drawn in Live Preview opens Obsidian's link menu instead: remember what was right-clicked.
    let lastContext: { el: Element; at: number } | null = null;
    const remember = (evt: MouseEvent) => {
      // Not `instanceof Element`: a pop-out window has its own Element class.
      const el = evt.target as Element | null;
      lastContext = el && typeof el.closest === "function" ? { el, at: Date.now() } : null;
    };
    this.registerDomEvent(this.app.workspace.containerEl.doc, "contextmenu", remember, { capture: true });
    this.registerEvent(this.app.workspace.on("window-open", (win) => this.registerDomEvent(win.doc, "contextmenu", remember, { capture: true })));
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, _file, source) => {
        if (!this.on || source !== "link-context-menu" || !lastContext || Date.now() - lastContext.at > 1000) return;
        addImageItems(menu, lastContext.el, "composure-companion");
      }),
    );

    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!this.on || !isMarkdown(file)) return;
        this.addAllItems(menu, file, "composure-companion");
      }),
    );

    // Several notes selected in the file explorer: the same choices, after a confirmation. Obsidian has this menu's event from 1.4.10.
    if (requireApiVersion("1.4.10")) {
      this.registerEvent(
        this.app.workspace.on("files-menu", (menu, files) => {
          if (!this.on || !files.some(isMarkdown)) return;
          const section = "composure-companion";
          const group = <K extends string>(fam: Family<K>) => {
            menu.addItem((item) => item.setTitle(fam.name).setIsLabel(true).setSection(section));
            for (const choice of fam.keys) {
              menu.addItem((item) =>
                item.setTitle(fam.label[choice]).setSection(section).onClick(() => void chooseForSeveral(this.app, fam, files, choice)),
              );
            }
          };
          group(this.style.fam);
          group(WIDTH);
        }),
      );
    }

    const actions = new ViewActions<ButtonId>(
      this.app.workspace,
      BUTTONS,
      (view, id, el) => {
        if (isMarkdown(view.file)) this.openButtonMenu(id, view, view.file, el);
      },
      (view, id) => this.buttonLabel(view, id),
    );
    this.viewActions = actions;
    this.register(() => actions.detachAll());
    this.app.workspace.onLayoutReady(() => {
      this.followTheme();
      const attach = () => {
        if (this.on) actions.attachAll();
      };
      this.registerEvent(this.app.workspace.on("layout-change", attach));
      this.registerEvent(this.app.workspace.on("active-leaf-change", attach));
      this.registerEvent(this.app.workspace.on("file-open", () => actions.refreshLabels()));
      this.registerEvent(this.app.metadataCache.on("changed", () => actions.refreshLabels()));
      this.greet();
    });
  }

  /** Switch the plugin on or off to match the active theme. */
  private followTheme(): void {
    const on = composureActive(this.app);
    if (on === this.on) return;
    this.on = on;
    if (on) {
      this.viewActions?.attachAll();
      this.propertyDisplay?.update(this.propertySettings);
      this.propertyDisplay?.hookNoteLoads();
      this.blockButtons.push(livePreviewButtons());
    } else {
      this.viewActions?.detachAll();
      this.propertyDisplay?.detach();
      this.blockButtons.length = 0;
    }
    this.app.workspace.updateOptions();
  }

  /** On load: say that the plugin needs Composure, or ask once how the person titles their notes. */
  private greet(): void {
    if (!this.on) {
      new Notice("Composure Companion does nothing until Composure is the active theme. Choose it in Settings, Appearance.", 8000);
      return;
    }
    if (!shouldAskTitle(this.titleAsked, this.themeValues)) return;
    let unloaded = false;
    const modal = new TitleQuestionModal(
      this.app,
      (value) => this.setThemeValue(settingById(TITLE_SETTING), value),
      () => {
        // However it was closed: an unanswered question keeps the theme's default and is not asked again.
        if (unloaded) return;
        this.titleAsked = true;
        void this.save();
      },
    );
    modal.open();
    // Turning the plugin off with the question open takes it away unanswered, to be asked next time.
    this.register(() => {
      unloaded = true;
      modal.close();
    });
  }

  /** Store a theme setting (nothing at its default) and apply it at once. */
  private setThemeValue(setting: ContractSetting, value: unknown): void {
    this.themeValues = withValue(this.themeValues, setting, value);
    this.themeBody?.apply();
    // A note without a style class follows the default note style, and its width with it.
    this.viewActions?.refreshLabels();
  }

  /** "Style: Everyday", "Style: Technical (default)", "Width: Standard (default)", or the plain name when the view has no note. */
  private buttonLabel(view: MarkdownView, id: ButtonId): string {
    const file = view.file;
    const label = <K extends string>({ fam, fallback }: Picker<K>) =>
      isMarkdown(file) ? tooltipIn(fam, cachedCssClasses(this.app, file), fallback(file)) : fam.name;
    return id === "style" ? label(this.style) : label(this.width);
  }

  private async save(): Promise<void> {
    await this.saveData({ properties: this.propertySettings, theme: this.themeValues, titleAsked: this.titleAsked });
  }

  /**
   * The theme's settings on body, in every window, while Composure is the active theme. A change of theme or of
   * light and dark mode fires `css-change`; everything is taken off body again when the plugin unloads.
   */
  private setUpThemeSettings(): void {
    const body = new ThemeBody(this.app, () => this.themeValues);
    this.themeBody = body;
    this.register(() => body.clear());
    body.addDocument(this.app.workspace.containerEl.doc);
    this.registerEvent(
      this.app.workspace.on("css-change", () => {
        body.apply();
        if (this.app.workspace.layoutReady) this.followTheme();
      }),
    );
    this.registerEvent(this.app.workspace.on("window-open", (win) => body.addDocument(win.doc)));
    this.registerEvent(this.app.workspace.on("window-close", (win) => body.removeDocument(win.doc)));
  }

  /** The button on each callout and image in Live Preview. */
  private setUpBlockButtons(): void {
    this.registerEditorExtension(this.blockButtons);
  }

  private setUpProperties(): void {
    const { metadataCache, vault } = this.app;
    const namesIn = (cache: CachedMetadata | null) => Object.keys(cache?.frontmatter ?? {});
    const display = new PropertyDisplay(this.app.workspace, this.propertySettings, () => vault.getMarkdownFiles().flatMap((f) => namesIn(metadataCache.getFileCache(f))));
    this.registerEvent(metadataCache.on("changed", (_file, _data, cache) => display.learnNames(namesIn(cache))));
    this.propertyDisplay = display;
    this.register(() => display.detach());
    // After Obsidian has drawn the note (its Properties editor is filled in after the open event).
    const refreshSoon = () =>
      window.setTimeout(() => {
        if (this.on) display.refresh();
      }, 0);
    this.app.workspace.onLayoutReady(() => {
      this.registerEvent(this.app.workspace.on("file-open", refreshSoon));
      this.registerEvent(this.app.workspace.on("layout-change", refreshSoon));
      this.registerEvent(this.app.workspace.on("active-leaf-change", refreshSoon));
      this.registerEvent(this.app.metadataCache.on("changed", refreshSoon));
    });
    this.addCommand({
      id: "toggle-hidden-properties",
      name: "Show or hide hidden properties",
      checkCallback: (checking) => {
        if (!this.on) return false;
        if (!checking) display.setShowAll(!display.showAll);
        return true;
      },
    });
    this.addSettingTab(
      new CompanionSettingTab(
        this.app,
        this,
        {
          get: () => this.themeValues,
          set: async (setting, value) => {
            this.setThemeValue(setting, value);
            await this.save();
          },
          active: () => composureActive(this.app),
          addDocument: (doc) => this.themeBody?.addDocument(doc),
          removeDocument: (doc) => this.themeBody?.removeDocument(doc),
        },
        () => this.propertySettings,
        async (next) => {
          this.propertySettings = next;
          await this.save();
          if (this.on) display.update(next);
        },
      ),
    );
  }

  /**
   * "Use the default note style", "Set note style: Everyday", …; "Use the note style's default width", "Set width:
   * Standard", …; "Set Properties layout: Vault setting", … The two "default" commands (`withDefault`) remove their
   * family's class, as Vault setting does, and Everyday where it is the vault's default.
   * Ids: `use-default`, `use-everyday`, `use-technical`, …; `use-width-default`, `use-width-standard`, …; `use-properties-vault`, …
   */
  private addChoiceCommands<K extends string>(
    picker: Picker<K>,
    idPrefix: string,
    nameOf: (label: string, choice: K | "default") => string,
    withDefault = false,
  ): void {
    const { fam } = picker;
    const choices: Array<K | "default"> = withDefault ? ["default", ...fam.keys] : [...fam.keys];
    for (const choice of choices) {
      const label = choice === "default" ? "default" : fam.label[choice];
      this.addCommand({
        id: `use-${idPrefix}${choice}`,
        name: nameOf(label, choice),
        checkCallback: (checking) => {
          const file = this.activeMarkdownFile();
          if (!file) return false;
          if (!checking) this.choose(picker, file, choice);
          return true;
        },
      });
    }
  }

  private addChooseCommand(): void {
    this.addCommand({
      id: "choose",
      name: "Choose note style and width…",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        const file = view?.file;
        if (!this.on || !view || !isMarkdown(file)) return false;
        if (!checking) this.openMenuAt(file, this.viewActions?.actionOf(view, "style") ?? view.contentEl);
        return true;
      },
    });
  }

  /** The vault's default note style, from the theme's settings (Composure COM-126). */
  private readonly defaultStyle = (): Preset => defaultStyleOf(this.themeValues);
  /** The note styles; a note without a style class follows the vault's default, so the family changes with it. */
  private readonly style: Picker<Preset> = (() => {
    const { defaultStyle } = this;
    return {
      get fam() {
        return PRESENTATION_BY_DEFAULT[defaultStyle()];
      },
      fallback: defaultStyle,
    };
  })();
  /** A note without a Properties class follows the vault's Properties display setting. */
  private readonly properties: Picker<PropertiesLayout> = fixedPicker(PROPERTIES);
  /** The width `file` follows without a width class: its note style's default width (CCP-27). */
  private readonly width: Picker<Width> = { fam: WIDTH, fallback: (file) => readWidthDefault(cachedCssClasses(this.app, file), this.defaultStyle()) };

  /** Write `choice` to exactly `file`, then say what happened. */
  private choose<K extends string>({ fam, fallback }: Picker<K>, file: TFile, choice: K | "default"): void {
    void chooseAndNotify(this.app, fam, file, choice, fallback(file));
  }

  /** The active note, for the commands; none while the plugin is switched off. */
  private activeMarkdownFile(): TFile | null {
    if (!this.on) return null;
    const file = this.app.workspace.getActiveViewOfType(MarkdownView)?.file;
    return isMarkdown(file) ? file : null;
  }

  /** One button's menu, under the button: the note styles, the Properties layout and Tables and embeds; or the widths. */
  private openButtonMenu(id: ButtonId, view: MarkdownView, file: TFile, anchor: HTMLElement): void {
    const menu = new Menu();
    addCheckItems(this.app, menu, file);
    if (id === "style") {
      const shown = new Set<string>();
      this.addFamily(menu, this.style, file, undefined, shown, false);
      menu.addSeparator();
      this.addFamily(menu, this.properties, file, undefined, shown);
      menu.addSeparator();
      menu.addItem((item) => item.setTitle("Tables and embeds…").setIcon("table").onClick(() => this.openPanel(view, file)));
    } else this.addFamily(menu, this.width, file, undefined, new Set(), false);
    this.showUnder(menu, anchor);
  }

  /** The tables and embeds panel for `file`, previewed on `view`. */
  private openPanel(view: MarkdownView, file: TFile): void {
    const vault = vaultOf(this.themeValues);
    new TogglePanel(this.app, view, file, vault, (f, wanted) => void togglesAndNotify(this.app, f, wanted, vault)).open();
  }

  /** Open both families' choices for `file` (the Choose command). The file is captured here. */
  private openMenuAt(file: TFile, anchor: HTMLElement): void {
    const menu = new Menu();
    this.addAllItems(menu, file);
    this.showUnder(menu, anchor);
  }

  private showUnder(menu: Menu, anchor: HTMLElement): void {
    const rect = anchor.getBoundingClientRect();
    if (anchor.hasClass(ACTION_CLASS)) {
      menu.showAtPosition({ x: rect.right, y: rect.bottom, left: true }, anchor.doc);
    } else {
      menu.showAtPosition({ x: rect.left + rect.width / 2, y: rect.top + 40 }, anchor.doc);
    }
  }

  private addFamily<K extends string>(
    menu: Menu,
    picker: Picker<K>,
    file: TFile,
    section: string | undefined,
    shown: Set<string>,
    label = true,
  ): void {
    const choose = (f: TFile, c: K) => this.choose(picker, f, c);
    addFamilyItems(this.app, menu, picker.fam, file, picker.fallback(file), choose, section, shown, label);
  }

  /** The note style choices, then the width choices, for `file`, each under its label. */
  private addAllItems(menu: Menu, file: TFile, section?: string): void {
    const shown = new Set<string>();
    addCheckItems(this.app, menu, file, section);
    this.addFamily(menu, this.style, file, section, shown);
    if (!section) menu.addSeparator();
    this.addFamily(menu, this.width, file, section, shown);
  }
}
