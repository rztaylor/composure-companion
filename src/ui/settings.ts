import { ExtraButtonComponent, PluginSettingTab, Setting, setIcon, TextComponent, type App, type DropdownComponent, type Plugin } from "obsidian";
import { changedPropertySettings, DEFAULT_PROPERTY_SETTINGS, completeRules, coveredBy, PROPERTY_RULES, RULE_LABEL, type PropertyRule, type PropertyRuleEntry, type PropertySettings } from "../core/properties.ts";
import { PRESENTATION, PRESETS, type Preset } from "../core/presets.ts";
import { changedTitles, CONTRACT, defaultStyleOf, optionLabel, shownValue, type ContractSection, type ContractSetting, type ThemeValues } from "../core/themeSettings.ts";

/** Adds one setting to a group, or to `inside`, a container within the group. */
type AddSetting = (cb: (setting: Setting) => void, inside?: HTMLElement) => void;

/** What a folded group says of itself: read when it folds, because a rule is edited without drawing the page again. */
interface GroupSummary {
  holds: string;
  changed: string[];
}

interface SettingsGroup {
  body: HTMLElement;
  add: AddSetting;
}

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
  summary: () => GroupSummary,
  onToggle: (open: boolean) => void,
): SettingsGroup {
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
    const { holds, changed } = summary();
    head.setDesc(isOpen ? "" : `${holds}.${changed.length > 0 ? ` Changed: ${changed.join(", ")}.` : ""}`);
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
  return { body, add: (cb, inside = body) => cb(new Setting(inside)) };
}

/** An icon button with a tooltip. The click handler returns nothing: one that returned a Setting froze Obsidian 1.15.1 (CCP-37). */
function iconButton(parent: HTMLElement, icon: string, tooltip: string, onClick: () => void, disabled = false): ExtraButtonComponent {
  return new ExtraButtonComponent(parent)
    .setIcon(icon)
    .setTooltip(tooltip)
    .setDisabled(disabled)
    .onClick(() => {
      onClick();
    });
}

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
  /** Which groups are open, by id, for as long as the plugin runs; a group not listed is as at first. */
  private readonly openGroups = new Map<string, boolean>();

  /** The visibility rules as edited on the page, unnamed ones included; read again each time it opens. */
  private rules?: PropertyRuleEntry[];

  display(): void {
    this.rules = undefined;
    this.draw();
  }

  private draw(): void {
    const { containerEl } = this;
    containerEl.empty();
    const doc = containerEl.ownerDocument;
    if (doc !== this.app.workspace.containerEl.doc && doc !== this.shownIn) {
      this.shownIn = doc;
      this.theme.addDocument(doc);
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
      const { add } = this.group(containerEl, section.id, section.title, () => ({
        holds: section.settings.map((x) => x.title).join(", "),
        changed: changedTitles(values, section.settings),
      }));
      const style = this.styleRow(add, section, values);
      for (const s of section.settings) {
        // A look that a note style has anyway is not offered for it (Centred, in all but Technical).
        if (s.kind === "style-toggle" && !s.classes[style]) continue;
        add((row) => this.themeRow(row, s, values, style));
      }
      if (i === 0) this.displayProperties(containerEl);
    });
  }

  hide(): void {
    if (this.shownIn) this.theme.removeDocument(this.shownIn);
    this.shownIn = undefined;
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
    // No `instanceof HTMLElement`: the Settings window has its own HTMLElement class.
    const row = active && containerEl.contains(active) ? active.closest(".setting-item") : null;
    const at = row ? [rows().indexOf(row), row === active ? -1 : focusables(row).indexOf(active as HTMLElement)] : null;
    this.draw();
    if (!at) return;
    const again = rows()[at[0]];
    const target = again && (at[1] < 0 ? (again as HTMLElement) : focusables(again)[at[1]] ?? focusables(again)[0]);
    target?.focus();
  }

  private group(containerEl: HTMLElement, id: string, heading: string, summary: () => GroupSummary): SettingsGroup {
    const open = this.openGroups.get(id) ?? OPEN_AT_FIRST.has(id);
    return foldingGroup(containerEl, heading, open, summary, (isOpen) => this.openGroups.set(id, isOpen));
  }

  /** The note style whose switches are shown, for as long as the plugin runs; the vault's default at first. */
  private shownStyle?: Preset;

  /** For a section with a switch per note style: the menu that picks the style. Returns the style shown. */
  private styleRow(add: AddSetting, section: ContractSection, values: ThemeValues): Preset {
    const style = this.shownStyle ?? defaultStyleOf(values);
    const toggles = section.settings.filter((s) => s.kind === "style-toggle");
    if (toggles.length === 0) return style;
    add((row) => {
      row
        .setName("Note style")
        .setDesc("Each note style has its own settings here, and they apply to every note of that style.")
        .addDropdown((d) => {
          for (const p of PRESETS) {
            const on = toggles.filter((s) => shownValue(values, s).includes(p)).length;
            d.addOption(p, on > 0 ? `${PRESENTATION.label[p]} (${on} on)` : PRESENTATION.label[p]);
          }
          d.setValue(style).onChange((v) => {
            this.shownStyle = v as Preset;
            this.redraw();
          });
        });
    });
    return style;
  }

  private themeRow(row: Setting, s: ContractSetting, values: ThemeValues, style: Preset): void {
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
      case "style-toggle": {
        const on = shownValue(values, s);
        row.addToggle((t) =>
          t.setValue(on.includes(style)).onChange((v) => {
            // Once a switch is used the page stays on its style, whatever the default becomes.
            this.shownStyle = style;
            set(v ? [...on, style] : on.filter((p) => p !== style), true);
          }),
        );
        break;
      }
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
    const change = async (next: Partial<PropertySettings>, redraw = false) => {
      await this.save({ ...this.get(), ...next });
      if (redraw) this.redraw();
    };

    /** A rule menu; `markDefault` marks Default visibility's default, as the theme's menus mark theirs. */
    const dropdown = (value: PropertyRule, onChange: (r: PropertyRule) => void, markDefault = false) => (d: DropdownComponent) => {
      for (const r of PROPERTY_RULES) d.addOption(r, markDefault && r === DEFAULT_PROPERTY_SETTINGS.defaultRule ? `${RULE_LABEL[r]} (default)` : RULE_LABEL[r]);
      d.setValue(value).onChange((v) => onChange(v as PropertyRule));
    };

    const LABEL = { foldOnOpen: "Folded on open", defaultRule: "Default visibility", rules: "Visibility rules" } as const;
    const { body, add: properties } = this.group(containerEl, PROPERTIES_GROUP, "Properties", () => ({
      holds: "Folded on open, Default visibility, Visibility rules",
      changed: changedPropertySettings(this.get()).map((k) => LABEL[k]),
    }));
    // Braces: a Setting has a `then` method, so a callback that returned one would count as returning a promise.
    properties((row) => {
      row
        .setName("Folded on open")
        .setDesc("Unfold to edit; the note stays unfolded while it is open.")
        .addToggle((t) => t.setValue(s.foldOnOpen).onChange((v) => void change({ foldOnOpen: v }, true)));
    });
    properties((row) => {
      row
        .setName("Default visibility")
        .setDesc("For properties no rule below matches. Notes are not changed.")
        .addDropdown(dropdown(s.defaultRule, (r) => void change({ defaultRule: r }, true), true));
    });
    this.displayRules(body, properties, dropdown, (rules, redraw) => change({ rules }, redraw));
  }

  /**
   * The visibility rules, edited where they stand (owner, CCP-56): a heading with a button that adds an empty rule
   * at the end, then a row for each rule with its name in a text box. The page keeps its own list while it is
   * open, because a rule without a name yet is shown but never saved.
   */
  private displayRules(
    groupEl: HTMLElement,
    add: AddSetting,
    dropdown: (value: PropertyRule, onChange: (r: PropertyRule) => void) => (d: DropdownComponent) => void,
    save: (rules: PropertyRuleEntry[], redraw?: boolean) => Promise<void>,
  ): void {
    const list = (this.rules ??= this.get().rules.map((e) => ({ ...e })));
    const store = (redraw = false) => void save(completeRules(list), redraw);
    add((row) => {
      row
        .setName("Visibility rules")
        .setDesc("Each rule has a condition, a property name in which * stands for any characters: Wibble * matches every property starting with Wibble. The first rule that matches a property decides it; the others follow Default visibility.")
        .setHeading();
      row.settingEl.addClass("composure-companion-rules-heading");
      iconButton(row.nameEl, "plus", "Add a rule", () => {
        list.push({ name: "", rule: "always" });
        this.redraw();
        const boxes = this.containerEl.querySelectorAll<HTMLInputElement>(".composure-companion-rule input");
        boxes[boxes.length - 1]?.focus();
      });
    });

    // In a container of their own, indented under their heading (owner, CCP-53).
    const rulesEl = groupEl.createDiv({ cls: "composure-companion-rules" });
    /** Marks each rule that never decides anything. Run while typing, so it must not draw the rows again. */
    const checks: (() => void)[] = [];
    const checkAll = () => checks.forEach((check) => check());
    list.forEach((entry, i) => {
      add((row) => {
        row.settingEl.addClass("composure-companion-rule");
        const box = row.controlEl.createDiv({ cls: "composure-companion-condition" });
        const text = new TextComponent(box).setPlaceholder("status or Wibble *").setValue(entry.name);
        text.inputEl.setAttr("aria-label", `Condition of rule ${i + 1}`);
        text.onChange((v) => {
          entry.name = v;
          checkAll();
          store();
        });
        // Inside the box, so nothing moves; styles.css leaves it out while the condition is being typed.
        const unused = iconButton(box, "alert-triangle", "", () => {
          const above = this.containerEl.querySelectorAll<HTMLInputElement>(".composure-companion-condition input")[coveredBy(list, i) ?? i];
          above.focus();
          above.select();
        });
        checks.push(() => {
          const above = coveredBy(list, i);
          box.toggleClass("is-unused", above !== null);
          if (above !== null) unused.setTooltip(`Never used. “${list[above].name.trim()}” above it matches the same properties first.`);
        });
        row.addDropdown((d) => {
          dropdown(entry.rule, (r) => {
            entry.rule = r;
            store(true);
          })(d);
          d.selectEl.setAttr("aria-label", `Visibility of rule ${i + 1}`);
        });
        const move = (to: number) => {
          list.splice(to, 0, ...list.splice(i, 1));
          store(true);
        };
        iconButton(row.controlEl, "arrow-up", "Move up", () => move(i - 1), i === 0);
        iconButton(row.controlEl, "arrow-down", "Move down", () => move(i + 1), i === list.length - 1);
        iconButton(row.controlEl, "trash", "Remove this rule", () => {
          list.splice(i, 1);
          store(true);
        });
      }, rulesEl);
    });
    checkAll();
  }
}
