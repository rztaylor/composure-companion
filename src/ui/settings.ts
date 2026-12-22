import { PluginSettingTab, Setting, setIcon, type App, type DropdownComponent, type Plugin } from "obsidian";
import { changedPropertySettings, DEFAULT_PROPERTY_SETTINGS, patternProblem, PROPERTY_RULES, RULE_LABEL, type PropertyRule, type PropertyRuleEntry, type PropertySettings } from "../core/properties.ts";
import { changedTitles, CONTRACT, optionLabel, shownValue, type ContractSetting, type ThemeValues } from "../core/themeSettings.ts";

/** Adds one setting to a group. */
type AddSetting = (cb: (setting: Setting) => void) => void;

/**
 * A group of settings that folds: a heading row, then its settings in a container that is hidden while folded.
 * Plain `Setting.setHeading()` rows, not `SettingGroup` (Obsidian 1.11), so the plugin keeps its
 * `minAppVersion` of 1.4.4 (owner, 2026-12-17 and 2026-12-21). The heading is a button (Enter or Space folds
 * and unfolds it); folded, its description names what the group holds and what is changed in it.
 */
function foldingGroup(
  containerEl: HTMLElement,
  heading: string,
  open: boolean,
  summary: { holds: string; changed: string[] },
  onToggle: (open: boolean) => void,
): AddSetting {
  const head = new Setting(containerEl).setName(heading).setHeading();
  const body = containerEl.createDiv({ cls: "composure-companion-group" });
  const icon = createSpan({ cls: "composure-companion-fold-icon" });
  head.nameEl.prepend(icon);
  const el = head.settingEl;
  el.addClass("composure-companion-group-heading");
  el.setAttr("role", "button");
  el.setAttr("tabindex", "0");
  const show = (isOpen: boolean) => {
    body.toggle(isOpen);
    el.setAttr("aria-expanded", String(isOpen));
    setIcon(icon, isOpen ? "chevron-down" : "chevron-right");
    const changed = summary.changed.length > 0 ? ` Changed: ${summary.changed.join(", ")}.` : "";
    head.setDesc(isOpen ? "" : `${summary.holds}.${changed}`);
  };
  let isOpen = open;
  const toggle = () => {
    isOpen = !isOpen;
    show(isOpen);
    onToggle(isOpen);
  };
  el.addEventListener("click", toggle);
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle();
    }
  });
  show(isOpen);
  return (cb) => cb(new Setting(body));
}

/** The CSS of the folding headings, added while the settings tab is open. */
const GROUP_CSS = `
.composure-companion-group-heading { cursor: pointer; }
.composure-companion-group-heading .setting-item-name { display: flex; align-items: center; gap: var(--size-2-2, 4px); }
.composure-companion-fold-icon { display: inline-flex; color: var(--icon-color); }
.composure-companion-group-heading .setting-item-description { padding-inline-start: calc(var(--icon-s, 16px) + var(--size-2-2, 4px)); }
.composure-companion-fold-icon .svg-icon { width: var(--icon-s, 16px); height: var(--icon-s, 16px); }
.composure-companion-group-heading:focus-visible { box-shadow: 0 0 0 2px var(--background-modifier-border-focus); border-radius: var(--radius-s); }
`;

/** Only Essentials is open when the page first opens (owner, CCP-35); the others are folded. */
const OPEN_AT_FIRST = new Set(["composure-section-essentials"]);
const PROPERTIES_GROUP = "composure-companion-properties";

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
 * own (folding and hiding Properties). Every change is saved and applied at once.
 */
export class CompanionSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    plugin: Plugin,
    private readonly theme: ThemeSettingsAccess,
    private readonly get: () => PropertySettings,
    private readonly save: (settings: PropertySettings) => Promise<void>,
  ) {
    super(app, plugin);
  }

  private shownIn?: Document;
  private styleEl?: HTMLStyleElement;
  /** Which groups are open, by id, for as long as the plugin runs; a group not listed is as at first. */
  private readonly openGroups = new Map<string, boolean>();

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const doc = containerEl.ownerDocument;
    if (doc !== document && doc !== this.shownIn) {
      this.shownIn = doc;
      this.theme.addDocument(doc);
    }
    if (!this.styleEl || this.styleEl.ownerDocument !== doc) {
      this.styleEl?.remove();
      this.styleEl = doc.head.createEl("style", { attr: { id: "composure-companion-settings" }, text: GROUP_CSS });
    }
    if (!this.theme.active()) {
      containerEl.createEl("p", {
        cls: "setting-item-description",
        text: "Composure is not the active theme, so the plugin is doing nothing. These settings take effect when you choose Composure in Settings, Appearance, Themes.",
      });
    }
    // The theme's groups, with the plugin's Properties group after Essentials (owner, CCP-35).
    const values = this.theme.get();
    CONTRACT.sections.forEach((section, i) => {
      const add = this.group(containerEl, section.id, section.title, {
        holds: section.settings.map((x) => x.title).join(", "),
        changed: changedTitles(values, section.settings),
      });
      for (const s of section.settings) add((row) => this.themeRow(row, s, values));
      if (i === 0) this.displayProperties(containerEl);
    });
  }

  hide(): void {
    if (this.shownIn) this.theme.removeDocument(this.shownIn);
    this.shownIn = undefined;
    this.styleEl?.remove();
    this.styleEl = undefined;
    super.hide();
  }

  /**
   * Draw the page again (a summary or a restore button changes), keeping the keyboard where it was: the control
   * that had focus, found by its row's place on the page and its place in the row, is focused again.
   */
  private redraw(): void {
    const { containerEl } = this;
    const active = containerEl.ownerDocument.activeElement;
    const focusables = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>("select, input, button, [tabindex], .clickable-icon"));
    const rows = () => Array.from(containerEl.querySelectorAll(".setting-item"));
    const row = active instanceof HTMLElement && containerEl.contains(active) ? active.closest(".setting-item") : null;
    const at = row ? [rows().indexOf(row), row === active ? -1 : focusables(row).indexOf(active as HTMLElement)] : null;
    this.display();
    if (!at) return;
    const again = rows()[at[0]];
    const target = again && (at[1] < 0 ? (again as HTMLElement) : focusables(again)[at[1]] ?? focusables(again)[0]);
    target?.focus();
  }

  private group(containerEl: HTMLElement, id: string, heading: string, summary: { holds: string; changed: string[] }): AddSetting {
    const open = this.openGroups.get(id) ?? OPEN_AT_FIRST.has(id);
    return foldingGroup(containerEl, heading, open, summary, (isOpen) => this.openGroups.set(id, isOpen));
  }

  private themeRow(row: Setting, s: ContractSetting, values: ThemeValues): void {
    row.setName(s.title);
    if (s.description) row.setDesc(s.description);
    const set = (value: unknown, redraw = false) =>
      void this.theme.set(s, value).then(() => {
        if (redraw) this.redraw();
      });
    switch (s.kind) {
      case "choice":
      case "variable-choice":
        row.addDropdown((d) => {
          for (const o of s.options) d.addOption(o.value, optionLabel(s, o));
          d.setValue(shownValue(values, s)).onChange((v) => set(v, true));
        });
        this.resetButton(row, s, values, set);
        break;
      case "toggle":
        row.addToggle((t) => t.setValue(shownValue(values, s)).onChange((v) => set(v, true)));
        this.resetButton(row, s, values, set);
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

  /** A button that restores the default, shown only while the setting is changed. */
  private resetButton(row: Setting, s: ContractSetting, values: ThemeValues, set: (value: unknown, redraw?: boolean) => void): void {
    if (values[s.id] === undefined) return;
    row.addExtraButton((b) =>
      b
        .setIcon("rotate-ccw")
        .setTooltip("Restore the default")
        .onClick(() => set(undefined, true)),
    );
  }

  private displayProperties(containerEl: HTMLElement): void {
    const s = this.get();
    const change = async (next: PropertySettings, redraw = false) => {
      await this.save(next);
      if (redraw) this.redraw();
    };

    /** A rule menu; `markDefault` marks Default visibility's default, as the theme's menus mark theirs. */
    const dropdown = (value: PropertyRule, onChange: (r: PropertyRule) => void, markDefault = false) => (d: DropdownComponent) => {
      for (const r of PROPERTY_RULES) d.addOption(r, markDefault && r === DEFAULT_PROPERTY_SETTINGS.defaultRule ? `${RULE_LABEL[r]} (default)` : RULE_LABEL[r]);
      d.setValue(value).onChange((v) => onChange(v as PropertyRule));
    };

    const changed = changedPropertySettings(s);
    const properties = this.group(containerEl, PROPERTIES_GROUP, "Properties", {
      holds: "Folded on open, Default visibility, Visibility rules",
      changed: changed.map((k) => ({ foldOnOpen: "Folded on open", defaultRule: "Default visibility", rules: "Visibility rules" })[k]),
    });
    properties((row) =>
      row
        .setName("Folded on open")
        .setDesc("Unfold to edit; the note stays unfolded while it is open.")
        .addToggle((t) => t.setValue(s.foldOnOpen).onChange((v) => change({ ...s, foldOnOpen: v }, true))),
    );
    properties((row) =>
      row
        .setName("Default visibility")
        .setDesc("For properties no rule below matches. Notes are not changed.")
        .addDropdown(dropdown(s.defaultRule, (r) => void change({ ...s, defaultRule: r }, true), true)),
    );

    const rules = properties;
    rules((row) =>
      row
        .setName("Visibility rules")
        .setDesc("The first rule that matches a property decides it; properties no rule matches follow Default visibility. * stands for any characters: Wibble * matches every property starting with Wibble.")
        .setHeading(),
    );
    const list = s.rules;
    const withList = (next: PropertyRuleEntry[]) => void change({ ...s, rules: next }, true);
    list.forEach((entry, i) => {
      rules((row) => {
        row.setName(entry.name);
        const problem = patternProblem(entry.name);
        if (problem) row.setDesc(`Not applied: ${problem}`);
        row.addDropdown(dropdown(entry.rule, (r) => withList(list.map((e, j) => (j === i ? { ...e, rule: r } : e)))));
        const move = (to: number) => {
          const next = [...list];
          next.splice(to, 0, ...next.splice(i, 1));
          withList(next);
        };
        row.addExtraButton((b) => {
          b.setIcon("arrow-up").setTooltip(`Move ${entry.name} up`).onClick(() => move(i - 1));
          b.setDisabled(i === 0);
        });
        row.addExtraButton((b) => {
          b.setIcon("arrow-down").setTooltip(`Move ${entry.name} down`).onClick(() => move(i + 1));
          b.setDisabled(i === list.length - 1);
        });
        row.addExtraButton((b) =>
          b
            .setIcon("trash")
            .setTooltip(`Remove the rule for ${entry.name}`)
            .onClick(() => withList(list.filter((_, j) => j !== i))),
        );
      });
    });

    let draft = "";
    let draftRule: PropertyRule = "always";
    rules((row) => {
      const explain = (text: string) => row.setDesc(text);
      const plain = "A property name, as in Properties, or a pattern with *. A new rule goes at the end of the list.";
      row
        .setName("Add a rule")
        .setDesc(plain)
        .addText((t) =>
          t.setPlaceholder("status or Wibble *").onChange((v) => {
            draft = v.trim();
            const problem = draft ? patternProblem(draft) : null;
            explain(problem ? `Cannot add: ${problem}` : plain);
          }),
        )
        .addDropdown(dropdown(draftRule, (r) => (draftRule = r)))
        .addButton((b) =>
          b.setButtonText("Add").onClick(() => {
            if (!draft) return;
            const problem = patternProblem(draft);
            // Return nothing: a click handler that returned this row froze Obsidian 1.15.1 (CCP-37).
            if (problem) {
              explain(`Cannot add: ${problem}`);
              return;
            }
            // The same name again replaces its rule where it stands, so the order is kept.
            const at = list.findIndex((e) => e.name.toLowerCase() === draft.toLowerCase());
            withList(at >= 0 ? list.map((e, j) => (j === at ? { name: draft, rule: draftRule } : e)) : [...list, { name: draft, rule: draftRule }]);
          }),
        );
    });
  }
}
