import { PRESENTATION, PRESETS, type Preset } from "./presets.ts";
import CONTRACT_JSON from "./settings-contract.json" with { type: "json" };

/**
 * The Composure theme's settings, from its settings contract (`settings-contract.json`, copied from the theme
 * repository at the commit in `settings-contract.pin.json`). Pure logic: which classes and `--composure-user-*`
 * variables belong on `body` for the stored values, and what to add or remove to get there.
 * The rules for each kind are in the theme's `docs/dev/guides/Settings-contract.md`.
 */

/** The contract version this plugin understands. */
export const CONTRACT_VERSION = 2;

export type Mode = "light" | "dark";

export interface ContractOption {
  label: string;
  value: string;
}

interface Base {
  id: string;
  title: string;
  description?: string;
}

export interface ChoiceSetting extends Base {
  kind: "choice";
  options: ContractOption[];
  default: string;
}
export interface ToggleSetting extends Base {
  kind: "toggle";
  class: string;
  default: false;
}
/**
 * A switch for each note style named in `classes`, on for the styles in `default` (none when left out). A style's
 * class is on body while its switch is not at its default: it switches the look on, or off where the style has it.
 */
export interface StyleToggleSetting extends Base {
  kind: "style-toggle";
  classes: Partial<Record<Preset, string>>;
  default?: Preset[];
}
export interface VariableChoiceSetting extends Base {
  kind: "variable-choice";
  variable: string;
  options: ContractOption[];
  default: string;
}
export interface ThemedColourSetting extends Base {
  kind: "themed-colour";
  variable: string;
  default: { light: string; dark: string };
}
export interface InfoSetting extends Base {
  kind: "info";
  description: string;
}

export type ContractSetting = ChoiceSetting | ToggleSetting | StyleToggleSetting | VariableChoiceSetting | ThemedColourSetting | InfoSetting;

export interface ContractSection {
  id: string;
  title: string;
  settings: ContractSetting[];
}

export interface Contract {
  theme: string;
  version: number;
  sections: ContractSection[];
}

/** A colour per mode; a mode left out uses the theme's default. */
export type ColourValue = { light?: string; dark?: string };
/** A style toggle's value is the note styles it is on for. */
export type ThemeValue = string | boolean | ColourValue | Preset[];
/** Stored values by setting id. Only settings changed from their default are present. */
export type ThemeValues = Record<string, ThemeValue>;

const HEX = /^#[0-9a-f]{6}$/i;
const KINDS = new Set(["choice", "toggle", "style-toggle", "variable-choice", "themed-colour", "info"]);

/**
 * Checks the contract's shape and returns it typed. Throws on anything this plugin would apply wrongly:
 * another version, an unknown kind, a default that is not an option, a class or variable outside Composure's names.
 */
export function parseContract(raw: unknown): Contract {
  const fail = (why: string): never => {
    throw new Error(`Composure settings contract: ${why}`);
  };
  const c = raw as Contract;
  if (!c || typeof c !== "object") fail("not an object");
  if (c.theme !== "Composure") fail(`theme is ${String(c.theme)}`);
  if (c.version !== CONTRACT_VERSION) fail(`version ${String(c.version)}, expected ${CONTRACT_VERSION}`);
  if (!Array.isArray(c.sections)) fail("no sections");
  const ids = new Set<string>();
  for (const section of c.sections) {
    if (!section.id || !section.title || !Array.isArray(section.settings)) fail(`bad section ${String(section.id)}`);
    for (const s of section.settings) {
      if (!s.id || !s.title) fail(`a setting in ${section.id} has no id or title`);
      if (ids.has(s.id)) fail(`duplicate id ${s.id}`);
      ids.add(s.id);
      if (!KINDS.has(s.kind)) fail(`${s.id} has unknown kind ${String(s.kind)}`);
      const id = s.id;
      switch (s.kind) {
        case "choice":
        case "variable-choice":
          if (!Array.isArray(s.options) || s.options.length < 2) fail(`${id} has fewer than two options`);
          if (!s.options.some((o) => o.value === s.default)) fail(`${id}: default ${s.default} is not an option`);
          if (s.kind === "choice" && s.options.some((o) => !o.value.startsWith("composure-"))) fail(`${id}: a class outside composure-`);
          if (s.kind === "variable-choice" && !s.variable.startsWith("--composure-user-")) fail(`${id}: variable ${s.variable}`);
          break;
        case "toggle":
          if (!s.class?.startsWith("composure-")) fail(`${id}: class ${String(s.class)}`);
          if (s.default !== false) fail(`${id}: a toggle must default to off`);
          break;
        case "style-toggle": {
          const styles = Object.entries(s.classes ?? {});
          if (styles.length === 0) fail(`${id}: no note styles`);
          for (const [style, cls] of styles) {
            if (!(PRESETS as readonly string[]).includes(style)) fail(`${id}: note style ${style}`);
            if (!cls.startsWith("composure-")) fail(`${id}: class ${cls}`);
          }
          if (s.default !== undefined && !(Array.isArray(s.default) && s.default.every((p) => s.classes[p]))) fail(`${id}: default ${String(s.default)}`);
          break;
        }
        case "themed-colour":
          if (!s.variable.startsWith("--composure-user-")) fail(`${id}: variable ${s.variable}`);
          if (!HEX.test(s.default?.light ?? "") || !HEX.test(s.default?.dark ?? "")) fail(`${id}: default colours`);
          break;
        case "info":
          if (!(s as Base).description) fail(`${id}: info without a description`);
          break;
      }
    }
  }
  return c;
}

/** The contract this build of the plugin applies. */
export const CONTRACT: Contract = parseContract(CONTRACT_JSON);

export const allSettings = (contract: Contract): ContractSetting[] => contract.sections.flatMap((s) => s.settings);

const sameColour = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The note styles whose switch is not at its default when `setting` is on for `on`. */
const changedStyles = (setting: StyleToggleSetting, on: readonly Preset[]): Preset[] =>
  PRESETS.filter((p) => setting.classes[p] !== undefined && on.includes(p) !== (setting.default ?? []).includes(p));

/** The stored value for `setting` after choosing `value`; `undefined` when that is the default (nothing stored). */
export function storedValue(setting: ContractSetting, value: unknown): ThemeValue | undefined {
  switch (setting.kind) {
    case "choice":
    case "variable-choice":
      return typeof value === "string" && value !== setting.default && setting.options.some((o) => o.value === value) ? value : undefined;
    case "toggle":
      return value === true ? true : undefined;
    case "style-toggle": {
      if (!Array.isArray(value)) return undefined;
      const on = PRESETS.filter((p) => setting.classes[p] !== undefined && value.includes(p));
      return changedStyles(setting, on).length > 0 ? on : undefined;
    }
    case "themed-colour": {
      if (!value || typeof value !== "object") return undefined;
      const v = value as Record<string, unknown>;
      const out: ColourValue = {};
      for (const mode of ["light", "dark"] as const) {
        const c = v[mode];
        if (typeof c === "string" && HEX.test(c) && !sameColour(c, setting.default[mode])) out[mode] = c.toLowerCase();
      }
      return out.light || out.dark ? out : undefined;
    }
    case "info":
      return undefined;
  }
}

const SEAMLESS_SETTING = "composure-style-embed-seamless";

/** Stored values read from `data.json`: unknown ids, invalid values and defaults are dropped. */
export function normalizeThemeValues(raw: unknown, contract: Contract = CONTRACT): ThemeValues {
  const out: ThemeValues = {};
  if (!raw || typeof raw !== "object") return out;
  const r = raw as Record<string, unknown>;
  for (const s of allSettings(contract)) {
    const v = storedValue(s, r[s.id]);
    if (v !== undefined) out[s.id] = v;
  }
  // Seamless embedded notes was one switch for the whole vault in contract 1: on there is on for every note style.
  const seamless = allSettings(contract).find((s) => s.id === SEAMLESS_SETTING);
  if (seamless && r["composure-embed-seamless"] === true && !(SEAMLESS_SETTING in r)) {
    const v = storedValue(seamless, PRESETS);
    if (v !== undefined) out[SEAMLESS_SETTING] = v;
  }
  return out;
}

/** `values` with `setting` set to `value` (removed when that is the default). */
export function withValue(values: ThemeValues, setting: ContractSetting, value: unknown): ThemeValues {
  const next = { ...values };
  const v = storedValue(setting, value);
  if (v === undefined) delete next[setting.id];
  else next[setting.id] = v;
  return next;
}

/** The value shown in the control: the stored value, or the default. */
export function shownValue(values: ThemeValues, setting: ChoiceSetting | VariableChoiceSetting): string;
export function shownValue(values: ThemeValues, setting: ToggleSetting): boolean;
export function shownValue(values: ThemeValues, setting: StyleToggleSetting): Preset[];
export function shownValue(values: ThemeValues, setting: ThemedColourSetting): { light: string; dark: string };
export function shownValue(values: ThemeValues, setting: ContractSetting): unknown {
  const v = values[setting.id];
  switch (setting.kind) {
    case "choice":
    case "variable-choice":
      return typeof v === "string" ? v : setting.default;
    case "toggle":
      return v === true;
    case "style-toggle":
      return Array.isArray(v) ? v : (setting.default ?? []);
    case "themed-colour": {
      const c: ColourValue = v && typeof v === "object" && !Array.isArray(v) ? v : {};
      return { light: c.light ?? setting.default.light, dark: c.dark ?? setting.default.dark };
    }
    case "info":
      return undefined;
  }
}

export interface BodyState {
  classes: string[];
  variables: Record<string, string>;
}

/**
 * What belongs on `body` for `values` in `mode`. A setting at its default adds nothing: no default class and no
 * variable, so the theme's own defaults apply. A themed colour sets its variable to the current mode's colour,
 * and nothing in a mode whose colour is the default.
 */
export function bodyState(values: ThemeValues, mode: Mode, contract: Contract = CONTRACT): BodyState {
  const classes: string[] = [];
  const variables: Record<string, string> = {};
  for (const s of allSettings(contract)) {
    const v = storedValue(s, values[s.id]);
    if (v === undefined) continue;
    switch (s.kind) {
      case "choice":
        classes.push(v as string);
        break;
      case "toggle":
        classes.push(s.class);
        break;
      case "style-toggle":
        for (const style of changedStyles(s, v as Preset[])) classes.push(s.classes[style]!);
        break;
      case "variable-choice":
        variables[s.variable] = v as string;
        break;
      case "themed-colour": {
        const c = (v as ColourValue)[mode];
        if (c) variables[s.variable] = c;
        break;
      }
    }
  }
  return { classes, variables };
}

export const EMPTY_STATE: BodyState = { classes: [], variables: {} };

export interface BodyChanges {
  addClasses: string[];
  removeClasses: string[];
  setVariables: Record<string, string>;
  removeVariables: string[];
}

/** The changes that take `body` from what the plugin last applied to `next`. Names it did not apply are left alone. */
export function bodyChanges(applied: BodyState, next: BodyState): BodyChanges {
  const was = new Set(applied.classes);
  const now = new Set(next.classes);
  const setVariables: Record<string, string> = {};
  for (const [k, v] of Object.entries(next.variables)) if (applied.variables[k] !== v) setVariables[k] = v;
  return {
    addClasses: next.classes.filter((c) => !was.has(c)),
    removeClasses: applied.classes.filter((c) => !now.has(c)),
    setVariables,
    removeVariables: Object.keys(applied.variables).filter((k) => !(k in next.variables)),
  };
}

/** Every class and variable the contract names: the names the plugin may put on `body`. */
export function contractNames(contract: Contract = CONTRACT): { classes: Set<string>; variables: Set<string> } {
  const classes = new Set<string>();
  const variables = new Set<string>();
  for (const s of allSettings(contract)) {
    if (s.kind === "choice") for (const o of s.options) classes.add(o.value);
    if (s.kind === "toggle") classes.add(s.class);
    if (s.kind === "style-toggle") for (const c of Object.values(s.classes)) classes.add(c);
    if (s.kind === "variable-choice" || s.kind === "themed-colour") variables.add(s.variable);
  }
  return { classes, variables };
}

/** The setting with `id`; throws when the contract has none (a plugin that names a setting must find it). */
export function settingById(id: string, contract: Contract = CONTRACT): ContractSetting {
  const s = allSettings(contract).find((x) => x.id === id);
  if (!s) throw new Error(`No Composure setting ${id}`);
  return s;
}

/** The theme setting that names the note style of notes without a style class (Composure COM-126). */
export const DEFAULT_STYLE_SETTING = "composure-default-style";

/** The vault's default note style: the one the setting's class names, `composure-default-<style>`. */
export function defaultStyleOf(values: ThemeValues): Preset {
  const value = values[DEFAULT_STYLE_SETTING];
  return PRESETS.find((p) => value === `composure-default-${p}`) ?? "everyday";
}

/** How many of the style toggles in `settings` are not at their default for `style`. */
export function changedCount(values: ThemeValues, settings: readonly ContractSetting[], style: Preset): number {
  return settings.filter((s) => s.kind === "style-toggle" && changedStyles(s, shownValue(values, s)).includes(style)).length;
}

/** The label a setting's menu shows for an option: the default marked, unless its own label already says so. */
export function optionLabel(setting: ChoiceSetting | VariableChoiceSetting, option: ContractOption): string {
  if (option.value !== setting.default || /default/i.test(option.label)) return option.label;
  // "Source Serif 4 (built in)" becomes "Source Serif 4 (built in, default)".
  return option.label.endsWith(")") ? `${option.label.slice(0, -1)}, default)` : `${option.label} (default)`;
}

/** The titles of the settings in `settings` that differ from their defaults, in order: a style toggle with the styles changed, "Gridlines (Technical, Editorial)". */
export function changedTitles(values: ThemeValues, settings: readonly ContractSetting[]): string[] {
  return settings
    .filter((s) => values[s.id] !== undefined)
    .map((s) => (s.kind === "style-toggle" ? `${s.title} (${changedStyles(s, shownValue(values, s)).map((p) => PRESENTATION.label[p]).join(", ")})` : s.title));
}
