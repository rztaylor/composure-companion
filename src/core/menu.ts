// What the presentation and width menus show and what the plugin says after a choice.
// Pure logic: the Obsidian side passes in the note's `cssclasses` value and the body classes.

import { describeIn, parseCssClasses, PRESENTATION, PRESETS, WIDTHS, type Choice, type Family, type Plan, type Preset, type Width } from "./presets.ts";

export const PRESET_LABEL: Readonly<Record<Preset, string>> = PRESENTATION.label;

/**
 * The vault-wide default presentation, from the classes the theme's optional Style Settings choice puts
 * on `body` (`composure-default-technical` and so on). Editorial when the theme is active and no class
 * says otherwise; null (unknown) when the Composure theme is not active.
 */
export function vaultDefaultFrom(bodyClasses: Iterable<string>, themeActive: boolean): Preset | null {
  if (!themeActive) return null;
  const classes = new Set(bodyClasses);
  return PRESETS.find((p) => p !== "editorial" && classes.has(`composure-default-${p}`)) ?? "editorial";
}

/** The vault-wide default width (`composure-default-width-*` on `body`): Standard unless it says otherwise. */
export function widthDefaultFrom(bodyClasses: Iterable<string>, themeActive: boolean): Width | null {
  if (!themeActive) return null;
  const classes = new Set(bodyClasses);
  return WIDTHS.find((w) => w !== "standard" && classes.has(`composure-default-width-${w}`)) ?? "standard";
}

const defaultTitleIn = <K extends string>(fam: Family<K>, vaultDefault: K | null): string =>
  vaultDefault ? `Use default (${fam.label[vaultDefault]})` : "Use default";

export const defaultTitle = (vaultDefault: Preset | null): string => defaultTitleIn(PRESENTATION, vaultDefault);

export interface MenuEntry<K extends string = Preset> {
  choice: K | "default";
  title: string;
  /** The note's explicit choice (or Use default when it has none). */
  checked: boolean;
  disabled: boolean;
}

export interface MenuState<K extends string = Preset> {
  entries: MenuEntry<K>[];
  /** Short, non-interactive lines shown above the choices (conflict, unsupported value). */
  notes: string[];
}

export function menuStateIn<K extends string>(fam: Family<K>, raw: unknown, vaultDefault: K | null): MenuState<K> {
  const parsed = parseCssClasses(raw);
  const notes: string[] = [];
  let current: K | "default" | null = null;
  if (!parsed.ok) {
    notes.push("This note's cssclasses can't be changed here");
  } else {
    const d = describeIn(fam, parsed.classes, vaultDefault ?? undefined);
    current = d.explicit ?? "default";
    if (d.conflict && d.explicit) notes.push(`Several ${fam.conflictNoun} classes: ${fam.label[d.explicit]} is in effect`);
    if (parsed.form === "scalar" && parsed.classes.length > 1) {
      notes.push("Obsidian ignores several classes in one text value; choosing writes a list");
    }
  }
  const choices: Array<K | "default"> = ["default", ...fam.keys];
  const entries = choices.map((choice) => ({
    choice,
    title: choice === "default" ? defaultTitleIn(fam, vaultDefault) : fam.label[choice],
    checked: choice === current,
    disabled: false,
  }));
  return { entries, notes };
}

export const menuState = (raw: unknown, vaultDefault: Preset | null): MenuState => menuStateIn(PRESENTATION, raw, vaultDefault);

/** The short notice after a choice: what is in place now, that nothing changed, or why nothing was written. */
export function outcomeMessageIn<K extends string>(fam: Family<K>, plan: Plan, choice: K | "default", vaultDefault: K | null): string {
  if (plan.kind === "refuse") return plan.reason;
  const named = (k: K | null) => (k ? `default (${fam.label[k]})` : "default");
  if (plan.kind === "noop") return `Already ${choice === "default" ? `the ${named(vaultDefault)}` : fam.label[choice]}; nothing changed`;
  return `${fam.name}: ${choice === "default" ? named(vaultDefault) : fam.label[choice]}`;
}

export const outcomeMessage = (plan: Plan, choice: Choice, vaultDefault: Preset | null): string =>
  outcomeMessageIn(PRESENTATION, plan, choice, vaultDefault);
