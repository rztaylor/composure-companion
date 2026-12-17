import { PluginSettingTab, requireApiVersion, Setting, SettingGroup, type App, type DropdownComponent, type Plugin } from "obsidian";
import { PROPERTY_RULES, RULE_LABEL, type PropertyRule, type PropertySettings } from "../core/properties.ts";
import { CONTRACT, shownValue, type ContractSetting, type ThemeValues } from "../core/themeSettings.ts";

/** Adds one setting to a group. */
type AddSetting = (cb: (setting: Setting) => void) => void;

/**
 * A group of settings under a heading, drawn as Obsidian's own setting groups (`SettingGroup`, Obsidian 1.11);
 * on older versions, a heading row followed by the settings.
 */
function group(containerEl: HTMLElement, heading: string): AddSetting {
  if (requireApiVersion("1.11.0") && typeof SettingGroup === "function") {
    const g = new SettingGroup(containerEl).setHeading(heading);
    return (cb) => void g.addSetting(cb);
  }
  new Setting(containerEl).setName(heading).setHeading();
  return (cb) => cb(new Setting(containerEl));
}

export interface ThemeSettingsAccess {
  get: () => ThemeValues;
  /** Store `value` for `setting` (nothing at its default) and apply it at once. */
  set: (setting: ContractSetting, value: unknown) => Promise<void>;
  /** Whether Composure is the active theme now. */
  active: () => boolean;
  /** Keep the theme settings applied in `doc` too (the Settings window, which copies body when it opens). */
  addDocument: (doc: Document) => void;
  removeDocument: (doc: Document) => void;
}

/**
 * The plugin's settings tab: the Composure theme's settings, from the theme's settings contract, then the plugin's
 * own (style buttons and Properties display rules). Every change is saved and applied at once.
 */
export class CompanionSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    plugin: Plugin,
    private readonly theme: ThemeSettingsAccess,
    private readonly get: () => PropertySettings,
    private readonly save: (settings: PropertySettings) => Promise<void>,
    private readonly blockButtons: { get: () => boolean; set: (on: boolean) => Promise<void> },
  ) {
    super(app, plugin);
  }

  private shownIn?: Document;

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const doc = containerEl.ownerDocument;
    if (doc !== document && doc !== this.shownIn) {
      this.shownIn = doc;
      this.theme.addDocument(doc);
    }
    this.displayTheme(containerEl);
    this.displayPlugin(containerEl);
  }

  hide(): void {
    if (this.shownIn) this.theme.removeDocument(this.shownIn);
    this.shownIn = undefined;
    super.hide();
  }

  private displayTheme(containerEl: HTMLElement): void {
    if (!this.theme.active()) {
      containerEl.createEl("p", {
        cls: "setting-item-description",
        text: "Composure is not the active theme. Its settings below take effect when you choose Composure in Settings, Appearance, Themes.",
      });
    }
    const values = this.theme.get();
    for (const section of CONTRACT.sections) {
      const add = group(containerEl, section.title);
      for (const s of section.settings) add((row) => this.themeRow(row, s, values));
    }
  }

  private themeRow(row: Setting, s: ContractSetting, values: ThemeValues): void {
    row.setName(s.title);
    if (s.description) row.setDesc(s.description);
    const set = (value: unknown, redraw = false) =>
      void this.theme.set(s, value).then(() => {
        if (redraw) this.display();
      });
    switch (s.kind) {
      case "choice":
      case "variable-choice":
        row.addDropdown((d) => {
          for (const o of s.options) d.addOption(o.value, o.label);
          d.setValue(shownValue(values, s)).onChange((v) => set(v));
        });
        break;
      case "toggle":
        row.addToggle((t) => t.setValue(shownValue(values, s)).onChange((v) => set(v)));
        break;
      case "themed-colour": {
        const colour = { ...shownValue(values, s) };
        for (const mode of ["light", "dark"] as const) {
          row.controlEl.createSpan({ cls: "setting-item-description", text: mode === "light" ? "Light" : "Dark" });
          row.addColorPicker((c) =>
            c.setValue(colour[mode]).onChange((v) => {
              colour[mode] = v;
              set({ ...colour });
            }),
          );
        }
        row.addExtraButton((b) =>
          b
            .setIcon("rotate-ccw")
            .setTooltip("Restore the default colours")
            .onClick(() => set(undefined, true)),
        );
        break;
      }
      case "info":
        break;
    }
  }

  private displayPlugin(containerEl: HTMLElement): void {
    const s = this.get();
    const change = async (next: PropertySettings, redraw = false) => {
      await this.save(next);
      if (redraw) this.display();
    };

    group(containerEl, "Style buttons")((row) =>
      row
        .setName("Show a style button on callouts and images")
        .setDesc("In Live Preview, a swatch-book button on each top-level callout and image, shown when the pointer is over it, opens the block's options: printed manual, featured quote, hero image.")
        .addToggle((t) => t.setValue(this.blockButtons.get()).onChange((v) => void this.blockButtons.set(v))),
    );

    const dropdown = (value: PropertyRule, onChange: (r: PropertyRule) => void) => (d: DropdownComponent) => {
      for (const r of PROPERTY_RULES) d.addOption(r, RULE_LABEL[r]);
      d.setValue(value).onChange((v) => onChange(v as PropertyRule));
    };

    const properties = group(containerEl, "Properties");
    properties((row) =>
      row
        .setName("Fold properties when a note opens")
        .setDesc("Each note opens with Properties folded. Unfold to edit; the note stays unfolded while it is open.")
        .addToggle((t) => t.setValue(s.foldOnOpen).onChange((v) => change({ ...s, foldOnOpen: v }))),
    );
    properties((row) =>
      row
        .setName("Other properties")
        .setDesc("The rule for every property not listed under Rules for single properties. Display only: hidden properties stay in the note and in Source mode, and nothing is written to a note.")
        .addDropdown(dropdown(s.defaultRule, (r) => void change({ ...s, defaultRule: r }))),
    );

    const rules = group(containerEl, "Rules for single properties");
    for (const name of Object.keys(s.rules).sort((a, b) => a.localeCompare(b))) {
      rules((row) =>
        row
          .setName(name)
          .addDropdown(dropdown(s.rules[name]!, (r) => void change({ ...s, rules: { ...s.rules, [name]: r } })))
          .addExtraButton((b) =>
            b
              .setIcon("trash")
              .setTooltip(`Remove the rule for ${name}`)
              .onClick(() => {
                const next = { ...s.rules };
                delete next[name];
                void change({ ...s, rules: next }, true);
              }),
          ),
      );
    }

    let draft = "";
    let draftRule: PropertyRule = "always";
    rules((row) =>
      row
        .setName("Add a rule")
        .setDesc("A property name, as in Properties.")
        .addText((t) => t.setPlaceholder("status").onChange((v) => (draft = v.trim())))
        .addDropdown(dropdown(draftRule, (r) => (draftRule = r)))
        .addButton((b) =>
          b.setButtonText("Add").onClick(() => {
            if (!draft) return;
            const existing = Object.keys(s.rules).find((n) => n.toLowerCase() === draft.toLowerCase());
            const next = { ...s.rules };
            if (existing) delete next[existing];
            next[draft] = draftRule;
            void change({ ...s, rules: next }, true);
          }),
        ),
    );
  }
}
