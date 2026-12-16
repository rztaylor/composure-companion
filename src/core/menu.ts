// What the note style and width menus and buttons show and what the plugin says after a choice.
// Pure logic: the Obsidian side passes in the note's `cssclasses` value and the body classes.

import { describeIn, parseCssClasses, PRESENTATION, PRESETS, WIDTH, WIDTHS, type Choice, type Family, type Plan, type Preset, type Width } from "./presets.ts";

export const PRESET_LABEL: Readonly<Record<Preset, string>> = PRESENTATION.label;

/**
 * The vault-wide default note style, from the classes the theme's optional Style Settings choice puts on
 * `body` (`composure-default-technical` and so on). Editorial when no class says otherwise, and always
 * Editorial when the Composure theme is not active (its classes may be left on body).
 */
export function vaultDefaultFrom(bodyClasses: Iterable<string>, themeActive: boolean): Preset {
  if (!themeActive) return PRESENTATION.themeDefault;
  const classes = new Set(bodyClasses);
  return PRESETS.find((p) => p !== "editorial" && classes.has(`composure-default-${p}`)) ?? PRESENTATION.themeDefault;
}

/** The vault-wide default width (`composure-default-width-*` on `body`): Standard unless it says otherwise. */
export function widthDefaultFrom(bodyClasses: Iterable<string>, themeActive: boolean): Width {
  if (!themeActive) return WIDTH.themeDefault;
  const classes = new Set(bodyClasses);
  return WIDTHS.find((w) => w !== "standard" && classes.has(`composure-default-width-${w}`)) ?? WIDTH.themeDefault;
}

export interface MenuEntry<K extends string = Preset> {
  choice: K;
  title: string;
  /** The choice in effect: the note's own class, or the vault default when it has none. */
  checked: boolean;
  disabled: boolean;
}

export interface MenuState<K extends string = Preset> {
  entries: MenuEntry<K>[];
  /** Short, non-interactive lines shown above the choices (conflict, unsupported value). */
  notes: string[];
}

export interface InEffect<K extends string> {
  choice: K;
  /** True when the note has no class of the family and follows the vault default. */
  fromDefault: boolean;
}

/** What the note shows for one family, or null when its `cssclasses` can't be read. */
export function effectiveIn<K extends string>(fam: Family<K>, raw: unknown, vaultDefault: K): InEffect<K> | null {
  const parsed = parseCssClasses(raw);
  if (!parsed.ok) return null;
  const d = describeIn(fam, parsed.classes, vaultDefault);
  return { choice: d.effective, fromDefault: d.explicit === null };
}

/** A header button's tooltip: "Style: Technical", "Width: Standard (default)", or just the family's name. */
export function tooltipIn<K extends string>(fam: Family<K>, raw: unknown, vaultDefault: K): string {
  const e = effectiveIn(fam, raw, vaultDefault);
  if (!e) return fam.name;
  return `${fam.name}: ${fam.label[e.choice]}${e.fromDefault ? " (default)" : ""}`;
}

/**
 * One family's menu: its choices, the one in effect ticked, and lines about a conflict or an unsupported
 * value. There is no "Use default" entry: the commands remove a class.
 */
export function menuStateIn<K extends string>(fam: Family<K>, raw: unknown, vaultDefault: K): MenuState<K> {
  const parsed = parseCssClasses(raw);
  const notes: string[] = [];
  let current: K | null = null;
  if (!parsed.ok) {
    notes.push("This note's cssclasses can't be changed here");
  } else {
    const d = describeIn(fam, parsed.classes, vaultDefault);
    current = d.effective;
    if (d.conflict && d.explicit) notes.push(`Several ${fam.conflictNoun} classes: ${fam.label[d.explicit]} is in effect`);
    if (parsed.form === "scalar" && parsed.classes.length > 1) {
      notes.push("Obsidian ignores several classes in one text value; choosing writes a list");
    }
  }
  const entries = fam.keys.map((choice) => ({
    choice,
    title: fam.label[choice],
    checked: choice === current,
    disabled: false,
  }));
  return { entries, notes };
}

export const menuState = (raw: unknown, vaultDefault: Preset): MenuState => menuStateIn(PRESENTATION, raw, vaultDefault);

/** The short notice after a choice: what is in place now, that nothing changed, or why nothing was written. */
export function outcomeMessageIn<K extends string>(fam: Family<K>, plan: Plan, choice: K | "default", vaultDefault: K): string {
  if (plan.kind === "refuse") return plan.reason;
  const named = `default (${fam.label[vaultDefault]})`;
  if (plan.kind === "noop") return `Already ${choice === "default" ? `the ${named}` : fam.label[choice]}; nothing changed`;
  return `${fam.name}: ${choice === "default" ? named : fam.label[choice]}`;
}

export const outcomeMessage = (plan: Plan, choice: Choice, vaultDefault: Preset): string =>
  outcomeMessageIn(PRESENTATION, plan, choice, vaultDefault);
