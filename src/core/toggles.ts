// The theme's on/off note classes (seven table styles and seamless embeds) and the rules for changing them
// together. Pure logic, like presets.ts: no Obsidian, DOM or file access.

import { parseCssClasses, type Plan } from "./presets.ts";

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

export interface ToggleInfo {
  group: "Tables" | "Embeds";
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

export type ToggleState = { ok: true; on: Record<Toggle, boolean> } | { ok: false; reason: string };

/** Which toggles a note's `cssclasses` value has (exact, case-sensitive class names). */
export function toggleStateOf(raw: unknown): ToggleState {
  const parsed = parseCssClasses(raw);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };
  const present = new Set(parsed.classes);
  const on = Object.fromEntries(TOGGLES.map((t) => [t, present.has(TOGGLE_CLASS[t])])) as Record<Toggle, boolean>;
  return { ok: true, on };
}

/**
 * Decide what setting every toggle to `wanted` does to a `cssclasses` value, in one write.
 * - A toggle turned on is appended once if absent (in TOGGLES order); one turned off loses every copy.
 * - Every other class (other families, unrelated classes, other case) keeps its place and duplicates.
 * - No net change is a no-op, even for a scalar with several classes; a change writes a list, and an
 *   empty result deletes the property.
 */
export function planToggles(raw: unknown, wanted: Readonly<Record<Toggle, boolean>>): Plan {
  const parsed = parseCssClasses(raw);
  if (!parsed.ok) return { kind: "refuse", reason: parsed.reason };
  const { classes } = parsed;
  const present = new Set(classes);
  const off = new Set(TOGGLES.filter((t) => !wanted[t] && present.has(TOGGLE_CLASS[t])).map((t) => TOGGLE_CLASS[t]));
  const add = TOGGLES.filter((t) => wanted[t] && !present.has(TOGGLE_CLASS[t])).map((t) => TOGGLE_CLASS[t]);
  if (off.size === 0 && add.length === 0) return { kind: "noop" };
  const next = [...classes.filter((c) => !off.has(c)), ...add];
  return { kind: "write", next: next.length ? next : undefined, removed: [...off], added: null };
}
