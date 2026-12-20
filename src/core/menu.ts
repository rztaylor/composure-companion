// What the note style, width and Properties layout menus and buttons show and what the plugin says after a choice.
// Pure logic: the Obsidian side passes in the note's `cssclasses` value and the body classes.

import { describeIn, parseCssClasses, PRESENTATION, WIDTH_DEFAULT, WIDTHS, type Choice, type Family, type Plan, type Preset, type Width } from "./presets.ts";

export const PRESET_LABEL: Readonly<Record<Preset, string>> = PRESENTATION.label;

/**
 * The default width of a note style: the theme's per-style width setting (`composure-width-<style>-<width>` on
 * `body`), otherwise that style's own default (Technical Wider, the others Standard). The theme's default when
 * Composure is not active.
 */
export function widthDefaultFrom(bodyClasses: Iterable<string>, themeActive: boolean, preset: Preset): Width {
  const fallback = WIDTH_DEFAULT[preset];
  if (!themeActive) return fallback;
  const classes = new Set(bodyClasses);
  return WIDTHS.find((w) => classes.has(`composure-width-${preset}-${w}`)) ?? fallback;
}

/**
 * The width a note without a width class follows: the default width of its note style, which is its own style
 * class or, without one (or when its `cssclasses` can't be read), Everyday.
 */
export function noteWidthDefault(bodyClasses: Iterable<string>, themeActive: boolean, raw: unknown): Width {
  const parsed = parseCssClasses(raw);
  const preset = parsed.ok ? describeIn(PRESENTATION, parsed.classes).effective : PRESENTATION.themeDefault;
  return widthDefaultFrom(bodyClasses, themeActive, preset);
}

export interface MenuEntry<K extends string = Preset> {
  choice: K;
  title: string;
  /** The choice in effect: the note's own class, or the default when it has none (Everyday, a width default, Vault setting). */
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
  /**
   * True when the note has no class of the family and follows a default that is itself a class's look (a width).
   * False for a choice that is the absence of a class (Everyday): that is the note's own state, not a default.
   */
  fromDefault: boolean;
}

/** What the note shows for one family, or null when its `cssclasses` can't be read. */
export function effectiveIn<K extends string>(fam: Family<K>, raw: unknown, vaultDefault: K): InEffect<K> | null {
  const parsed = parseCssClasses(raw);
  if (!parsed.ok) return null;
  const d = describeIn(fam, parsed.classes, vaultDefault);
  return { choice: d.effective, fromDefault: d.explicit === null && fam.classOf[d.effective] !== null };
}

/** A header button's tooltip: "Style: Everyday", "Width: Standard (default)", or just the family's name. */
export function tooltipIn<K extends string>(fam: Family<K>, raw: unknown, vaultDefault: K): string {
  const e = effectiveIn(fam, raw, vaultDefault);
  if (!e) return fam.name;
  return `${fam.name}: ${fam.label[e.choice]}${e.fromDefault ? " (default)" : ""}`;
}

/**
 * One family's menu: its choices, the one in effect ticked, and lines about a conflict or an unsupported
 * value. A choice with no class (Everyday, the vault's Properties setting) removes the family's classes; the
 * width menu has no such entry, and its command removes the class.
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

/**
 * The short notice after a choice: what is in place now, that nothing changed, or why nothing was written.
 * "default" is offered only for the width, where it is the note style's default width.
 */
export function outcomeMessageIn<K extends string>(fam: Family<K>, plan: Plan, choice: K | "default", vaultDefault: K): string {
  if (plan.kind === "refuse") return plan.reason;
  const named = choice === "default" ? `the note style's default (${fam.label[vaultDefault]})` : fam.label[choice];
  if (plan.kind === "noop") return `${fam.name} already ${named}; nothing changed`;
  return `${fam.name}: ${named}`;
}

export const outcomeMessage = (plan: Plan, choice: Choice, vaultDefault: Preset): string =>
  outcomeMessageIn(PRESENTATION, plan, choice, vaultDefault);
