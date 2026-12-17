import { PluginSettingTab, Setting, type App, type Plugin } from "obsidian";
import { PROPERTY_RULES, RULE_LABEL, type PropertyRule, type PropertySettings } from "../core/properties.ts";

/** The plugin's settings tab: the Properties display rules. Every change is saved and applied at once. */
export class PropertiesSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    plugin: Plugin,
    private readonly get: () => PropertySettings,
    private readonly save: (settings: PropertySettings) => Promise<void>,
    private readonly blockButtons: { get: () => boolean; set: (on: boolean) => Promise<void> },
  ) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const s = this.get();
    const change = async (next: PropertySettings, redraw = false) => {
      await this.save(next);
      if (redraw) this.display();
    };

    new Setting(containerEl).setName("Callouts and images").setHeading();
    new Setting(containerEl)
      .setName("Show a style button on callouts and images")
      .setDesc("In Live Preview, a swatch-book button on each top-level callout and image, shown when the pointer is over it, opens the block's options: printed manual, featured quote, hero image.")
      .addToggle((t) => t.setValue(this.blockButtons.get()).onChange((v) => void this.blockButtons.set(v)));

    new Setting(containerEl).setName("Properties").setHeading();
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: "Display only: hidden properties stay in the note and in Source mode. Nothing is ever written to a note.",
    });

    new Setting(containerEl)
      .setName("Fold properties when a note opens")
      .setDesc("Each note opens with Properties folded. Unfold to edit; the note stays unfolded while it is open.")
      .addToggle((t) => t.setValue(s.foldOnOpen).onChange((v) => change({ ...s, foldOnOpen: v })));

    const dropdown = (value: PropertyRule, onChange: (r: PropertyRule) => void) => (d: import("obsidian").DropdownComponent) => {
      for (const r of PROPERTY_RULES) d.addOption(r, RULE_LABEL[r]);
      d.setValue(value).onChange((v) => onChange(v as PropertyRule));
    };

    new Setting(containerEl)
      .setName("Other properties")
      .setDesc("The rule for every property not listed below.")
      .addDropdown(dropdown(s.defaultRule, (r) => void change({ ...s, defaultRule: r })));

    new Setting(containerEl).setName("Rules for single properties").setHeading();
    for (const name of Object.keys(s.rules).sort((a, b) => a.localeCompare(b))) {
      new Setting(containerEl)
        .setName(name)
        .addDropdown(dropdown(s.rules[name]!, (r) => void change({ ...s, rules: { ...s.rules, [name]: r } })))
        .addExtraButton((b) =>
          b
            .setIcon("trash")
            .setTooltip(`Remove the rule for ${name}`)
            .onClick(() => {
              const rules = { ...s.rules };
              delete rules[name];
              void change({ ...s, rules }, true);
            }),
        );
    }

    let draft = "";
    let draftRule: PropertyRule = "always";
    new Setting(containerEl)
      .setName("Add a rule")
      .setDesc("A property name, as in Properties.")
      .addText((t) => t.setPlaceholder("status").onChange((v) => (draft = v.trim())))
      .addDropdown(dropdown(draftRule, (r) => (draftRule = r)))
      .addButton((b) =>
        b.setButtonText("Add").onClick(() => {
          if (!draft) return;
          const existing = Object.keys(s.rules).find((n) => n.toLowerCase() === draft.toLowerCase());
          const rules = { ...s.rules };
          if (existing) delete rules[existing];
          rules[draft] = draftRule;
          void change({ ...s, rules }, true);
        }),
      );
  }
}
