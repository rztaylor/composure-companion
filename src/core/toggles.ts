// The theme's on/off note classes (seven table styles and seamless embeds), what the vault switches on for each note
// style, and the rules for changing a note's own classes together. Pure logic, like presets.ts: no Obsidian, DOM or file access.

import { describeIn, parseCssClasses, PRESENTATION, PRESETS, type Plan, type Preset } from "./presets.ts";
import { defaultStyleOf, type ThemeValues } from "./themeSettings.ts";

export const TOGGLES = ["numbers", "striped", "grid", "tabular", "small", "nowrap", "center", "seamless"] as const;
export type Toggle = (typeof TOGGLES)[number];

export const TOGGLE_CLASS: Readonly<Record<Toggle, string>> = {
  numbers: "composure-table-numbers",
  striped: "composure-table-striped",
  grid: "composure-table-grid",
  tabular: "composure-table-tabular",
  small: "composure-table-small",
  nowrap: "composure-table-nowrap",
  center: "composure-table-center",
  seamless: "composure-embed-seamless",
};

export type ToggleGroup = "Tables" | "Embeds";

/** The class that leaves the vault's choices of a group out of one note (Composure COM-127); the note's own classes still count. */
export const OPT_OUT_CLASS: Readonly<Record<ToggleGroup, string>> = { Tables: "composure-table-plain", Embeds: "composure-embed-framed" };

export interface ToggleInfo {
  group: ToggleGroup;
  label: string;
  /** One line, from the theme's user guide (docs/user/writing.md). */
  description: string;
}

export const TOGGLE_INFO: Readonly<Record<Toggle, ToggleInfo>> = {
  numbers: { group: "Tables", label: "Row numbers", description: "A row number at the start of each row." },
  striped: { group: "Tables", label: "Stripes", description: "Every other row lightly shaded." },
  grid: { group: "Tables", label: "Gridlines", description: "A border around every cell." },
  tabular: { group: "Tables", label: "Aligned figures", description: "Figures of equal width, so columns of numbers line up." },
  small: { group: "Tables", label: "Small text", description: "Smaller text and tighter cells, to fit more columns." },
  nowrap: { group: "Tables", label: "No wrapping", description: "Cells never wrap; a table too wide for the note scrolls sideways." },
  center: { group: "Tables", label: "Centred", description: "A table narrower than the text is centred." },
  seamless: { group: "Embeds", label: "Seamless embeds", description: "Embedded notes read as part of the page, with no rule, indent or label." },
};

/** What the vault's settings say about notes: the default note style, and the toggles on for every note of each style. */
export interface Vault {
  defaultStyle: Preset;
  on: Readonly<Record<Preset, readonly Toggle[]>>;
}

/** The theme setting that switches a toggle on for a note style: `composure-style-table-grid` for `composure-table-grid`. */
export const toggleSetting = (t: Toggle): string => TOGGLE_CLASS[t].replace("composure-", "composure-style-");

export function vaultOf(values: ThemeValues): Vault {
  const onFor = (p: Preset) =>
    TOGGLES.filter((t) => {
      const styles = values[toggleSetting(t)];
      return Array.isArray(styles) && styles.includes(p);
    });
  return { defaultStyle: defaultStyleOf(values), on: Object.fromEntries(PRESETS.map((p) => [p, onFor(p)])) as Record<Preset, Toggle[]> };
}

const NO_VAULT: Vault = vaultOf({});

const inGroup = (g: ToggleGroup) => TOGGLES.filter((t) => TOGGLE_INFO[t].group === g);

export type ToggleState =
  /** `on`: what the note has, from the vault or its own classes. `style` and `vault`: its note style, and what the vault switches on for that. */
  { ok: true; on: Record<Toggle, boolean>; style: Preset; vault: readonly Toggle[] } | { ok: false; reason: string };

/** Which toggles a note with this `cssclasses` value has (exact, case-sensitive class names). */
export function toggleStateOf(raw: unknown, vault: Vault = NO_VAULT): ToggleState {
  const parsed = parseCssClasses(raw);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };
  const present = new Set(parsed.classes);
  const style = describeIn(PRESENTATION, parsed.classes, vault.defaultStyle).effective;
  const fromVault = vault.on[style];
  const on = Object.fromEntries(
    TOGGLES.map((t) => [t, present.has(TOGGLE_CLASS[t]) || (fromVault.includes(t) && !present.has(OPT_OUT_CLASS[TOGGLE_INFO[t].group]))]),
  ) as Record<Toggle, boolean>;
  return { ok: true, on, style, vault: fromVault };
}

/**
 * Decide what giving a note exactly the toggles in `wanted` does to its `cssclasses`, in one write. Tables and embeds
 * are decided apart; a group whose toggles are already as wanted is left as written.
 * - Everything the vault switches on is wanted: the note names only what it has beyond that. A class it already names
 *   stays, unless it was needed only beside an opt-out that goes.
 * - Something the vault switches on is not wanted: the note gets the group's opt-out class and names all it wants.
 * - A class is appended once if absent (the opt-out first, then in TOGGLES order); one that goes loses every copy.
 *   Every other class (other families, unrelated classes, other case) keeps its place and duplicates.
 * - No net change is a no-op, even for a scalar with several classes; a change writes a list, and an
 *   empty result deletes the property.
 */
export function planToggles(raw: unknown, wanted: Readonly<Record<Toggle, boolean>>, vault: Vault = NO_VAULT): Plan {
  const parsed = parseCssClasses(raw);
  const state = toggleStateOf(raw, vault);
  if (!parsed.ok) return { kind: "refuse", reason: parsed.reason };
  if (!state.ok) return { kind: "refuse", reason: state.reason };
  const { classes } = parsed;
  const present = new Set(classes);
  const remove = new Set<string>();
  const add: string[] = [];
  for (const group of ["Tables", "Embeds"] as const) {
    const toggles = inGroup(group);
    if (toggles.every((t) => wanted[t] === state.on[t])) continue;
    const optOut = OPT_OUT_CLASS[group];
    const fromVault = toggles.filter((t) => state.vault.includes(t));
    const needsOptOut = fromVault.some((t) => !wanted[t]);
    // An opt-out that does nothing now (the vault switches nothing on) was put there by hand: it stays.
    const dropsOptOut = !needsOptOut && fromVault.length > 0 && present.has(optOut);
    if (needsOptOut && !present.has(optOut)) add.push(optOut);
    if (dropsOptOut) remove.add(optOut);
    for (const t of toggles) {
      const cls = TOGGLE_CLASS[t];
      const given = !needsOptOut && fromVault.includes(t);
      if (!wanted[t] || (given && dropsOptOut)) {
        if (present.has(cls)) remove.add(cls);
      } else if (!given && !present.has(cls)) add.push(cls);
    }
  }
  if (remove.size === 0 && add.length === 0) return { kind: "noop" };
  const next = [...classes.filter((c) => !remove.has(c)), ...add];
  return { kind: "write", next: next.length ? next : undefined, removed: [...remove], added: null };
}

/** The classes that show `wanted` on a view whatever the vault switches on, for the panel's preview: present or absent. */
export function previewClasses(group: ToggleGroup, wanted: Readonly<Record<Toggle, boolean>>): [cls: string, on: boolean][] {
  return [[OPT_OUT_CLASS[group], true], ...inGroup(group).map((t): [string, boolean] => [TOGGLE_CLASS[t], wanted[t]])];
}
