// The Composure classes a note can carry (a note style, a width and a Properties layout) and the rules for
// changing a note's `cssclasses`. Pure logic: no Obsidian, DOM or file access, so it can be unit-tested in Node.

export const PRESETS = ["everyday", "technical", "editorial", "portfolio"] as const;
export type Preset = (typeof PRESETS)[number];

/** Each note style's class. Everyday's is needed only while the vault's default note style is another (Composure COM-126). */
export const PRESET_CLASS: Readonly<Record<Preset, string>> = {
  everyday: "composure-everyday",
  technical: "composure-technical",
  editorial: "composure-editorial",
  portfolio: "composure-portfolio",
};

export const WIDTHS = ["standard", "wide", "full"] as const;
export type Width = (typeof WIDTHS)[number];

export const WIDTH_CLASS: Readonly<Record<Width, string>> = {
  standard: "composure-standard",
  wide: "composure-wide",
  full: "composure-full",
};

/**
 * A family of Composure classes of which a note carries at most one: its note style, its width, or its
 * Properties layout. Choosing in one family never touches the other families' classes.
 */
export interface Family<K extends string> {
  /** Its name on its button, in tooltips and in notices ("Style", "Width"). */
  readonly name: string;
  readonly keys: readonly K[];
  /** Each choice's class; null for the choice that has none (the vault's Properties setting). */
  readonly classOf: Readonly<Record<K, string | null>>;
  readonly label: Readonly<Record<K, string>>;
  /** The choice written by removing the family's classes, because a note without one has it anyway; null when every choice is a class. */
  readonly bare: K | null;
  /** The classes this family adds or removes. Case-sensitive, like CSS classes. */
  readonly owned: ReadonlySet<string>;
  /** When a note carries several of the family's classes, the theme applies the first of these (classed choices only). */
  readonly priority: readonly K[];
  /** What a note without a class of the family follows when nothing else says otherwise. */
  readonly themeDefault: K;
  /** What the "default" command follows, as its notice says it. */
  readonly defaultNoun: string;
  /** "Several … classes" in a conflict line. */
  readonly conflictNoun: string;
}

const family = <K extends string>(f: Omit<Family<K>, "owned">): Family<K> => ({
  ...f,
  owned: new Set(f.keys.map((k) => f.classOf[k]).filter((c): c is string => c !== null)),
});

/**
 * The note styles in a vault whose default note style is `vaultDefault` (Composure COM-126). With several style
 * classes the theme shows Portfolio, then Technical, then Editorial, then Everyday. A note without one has the
 * default. Everyday is written as no class where it is the default, so an ordinary vault's notes stay clean;
 * under another default it needs its class, or the note would change with the vault.
 */
const presentation = (vaultDefault: Preset): Family<Preset> => family({
  name: "Style",
  keys: PRESETS,
  classOf: PRESET_CLASS,
  label: { everyday: "Everyday", technical: "Technical", editorial: "Editorial", portfolio: "Portfolio" },
  bare: vaultDefault === "everyday" ? "everyday" : null,
  priority: ["portfolio", "technical", "editorial", "everyday"],
  themeDefault: vaultDefault,
  defaultNoun: "the vault's default",
  conflictNoun: "style",
});

/** The note style family for each default note style a vault can have. */
export const PRESENTATION_BY_DEFAULT: Readonly<Record<Preset, Family<Preset>>> = {
  everyday: presentation("everyday"),
  technical: presentation("technical"),
  editorial: presentation("editorial"),
  portfolio: presentation("portfolio"),
};
/** The note styles as the theme has them with nothing set: the default is Everyday. */
export const PRESENTATION = PRESENTATION_BY_DEFAULT.everyday;

/** Full over Wider over Standard, as the theme's source order (`src/35-presets.css`, Widths). */
export const WIDTH: Family<Width> = family({
  name: "Width",
  keys: WIDTHS,
  classOf: WIDTH_CLASS,
  label: { standard: "Standard", wide: "Wider", full: "Full width" },
  bare: null,
  priority: ["full", "wide", "standard"],
  themeDefault: "standard",
  defaultNoun: "the note style's default",
  conflictNoun: "width",
});

/**
 * The width each note style opens at when neither the note nor the theme's per-style width setting says
 * otherwise (Composure COM-88, COM-92): Technical Wider, the others Standard. Standard is narrower in
 * Editorial and Portfolio; the theme owns the measures. `WIDTH.themeDefault` is Everyday's.
 */
export const WIDTH_DEFAULT: Readonly<Record<Preset, Width>> = { everyday: "standard", technical: "wide", editorial: "standard", portfolio: "standard" };

export const PROPERTIES_LAYOUTS = ["vault", "list", "strip"] as const;
export type PropertiesLayout = (typeof PROPERTIES_LAYOUTS)[number];

/**
 * How a note's Properties are laid out (Composure COM-97): the vault's Properties display setting (no class), or
 * this note as a list or as a strip whatever the setting. With both classes the theme shows the strip.
 */
export const PROPERTIES: Family<PropertiesLayout> = family({
  name: "Properties",
  keys: PROPERTIES_LAYOUTS,
  classOf: { vault: null, list: "composure-properties-list", strip: "composure-properties-strip" },
  label: { vault: "Default", list: "List", strip: "Strip" },
  bare: "vault",
  priority: ["strip", "list"],
  themeDefault: "vault",
  defaultNoun: "the vault's setting",
  conflictNoun: "Properties layout",
});

/**
 * How the `cssclasses` value was written:
 * - `missing`: no property;
 * - `empty`: the property with no classes (`cssclasses:`, `""`, `[]`, or only whitespace);
 * - `list`: a YAML list of strings (Obsidian's native form);
 * - `scalar`: a single string. Obsidian 1.15.1 applies a one-class scalar but ignores a scalar with
 *   several space-separated classes; the plugin reads it as those classes and writes a list back.
 */
export type Form = "missing" | "empty" | "list" | "scalar";

export type Parsed = { ok: true; classes: string[]; form: Form } | { ok: false; reason: string };

const UNSUPPORTED_HINT = "Edit the cssclasses property by hand first; the note was not changed.";

const kindOf = (v: unknown): string => {
  if (v === null) return "an empty item";
  if (Array.isArray(v)) return "a nested list";
  if (typeof v === "object") return "a map";
  return `a ${typeof v}`;
};

/** Read a `cssclasses` frontmatter value without changing it. Unsupported values are refused, never guessed at. */
export function parseCssClasses(raw: unknown): Parsed {
  if (raw === undefined) return { ok: true, classes: [], form: "missing" };
  if (raw === null) return { ok: true, classes: [], form: "empty" };
  if (typeof raw === "string") {
    if (raw.includes(",")) {
      return { ok: false, reason: `This note's cssclasses is one text value with a comma, which is ambiguous. ${UNSUPPORTED_HINT}` };
    }
    const classes = raw.trim().split(/\s+/).filter(Boolean);
    return classes.length ? { ok: true, classes, form: "scalar" } : { ok: true, classes: [], form: "empty" };
  }
  if (Array.isArray(raw)) {
    const items: unknown[] = raw;
    const bad = items.find((v) => typeof v !== "string");
    if (!items.every((v): v is string => typeof v === "string")) {
      return { ok: false, reason: `This note's cssclasses list contains ${kindOf(bad)}. ${UNSUPPORTED_HINT}` };
    }
    return items.length ? { ok: true, classes: [...items], form: "list" } : { ok: true, classes: [], form: "empty" };
  }
  return { ok: false, reason: `This note's cssclasses is ${kindOf(raw)}, not a list of classes. ${UNSUPPORTED_HINT}` };
}

export interface Description<K extends string> {
  /** The family's class written on the note (the one in effect if there are several), or null. */
  explicit: K | null;
  /** What the note looks like: the explicit choice, or the default. */
  effective: K;
  /** More than one different class of the family is present. */
  conflict: boolean;
  /** The distinct classes of the family present, in the note's order. */
  owned: string[];
}

/**
 * A note's state in one family. `fallback` is what a note without a class of the family follows: the family's
 * own default (the vault's note style, the Properties layout's Default), or for the width the note style's default width.
 */
export function describeIn<K extends string>(fam: Family<K>, classes: readonly string[], fallback: K = fam.themeDefault): Description<K> {
  const owned = [...new Set(classes.filter((c) => fam.owned.has(c)))];
  const present = new Set(owned);
  const explicit = fam.priority.find((k) => {
    const cls = fam.classOf[k];
    return cls !== null && present.has(cls);
  }) ?? null;
  return { explicit, effective: explicit ?? fallback, conflict: owned.length > 1, owned };
}

export type Plan =
  | { kind: "noop" }
  /** `next` undefined means: delete the property. `added` is null when the chosen class was already there. */
  | { kind: "write"; next: string[] | undefined; removed: string[]; added: string | null }
  | { kind: "refuse"; reason: string };

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * Decide what writing `choice` (of one family) does to a `cssclasses` value. Classes of other families
 * are unrelated classes here.
 * - A choice replaces every class of its family with exactly one, at the place of the first Composure
 *   class (appended if there was none). Unrelated classes keep their order, duplicates and case.
 * - "default", or the family's bare choice (Everyday where it is the vault's default), removes only the
 *   family's classes; the property is deleted when nothing is left. A note that already names the bare
 *   choice by its class is left alone.
 * - Nothing to change is a no-op, also for an empty property. A scalar with several classes is
 *   rewritten as a list (Obsidian ignores such a scalar) unless "default" finds nothing to remove.
 */
export function planChangeIn<K extends string>(fam: Family<K>, raw: unknown, choice: K | "default"): Plan {
  const parsed = parseCssClasses(raw);
  if (!parsed.ok) return { kind: "refuse", reason: parsed.reason };
  const { classes, form } = parsed;
  const isOwned = (cls: string) => fam.owned.has(cls);

  const removedSet = new Set<string>();
  const next: string[] = [];
  const target = choice === "default" || choice === fam.bare ? null : fam.classOf[choice];
  if (choice !== "default" && choice === fam.bare && classes.some(isOwned) && classes.every((c) => !isOwned(c) || c === fam.classOf[choice])) {
    return { kind: "noop" };
  }
  let placed = false;
  for (const cls of classes) {
    if (!isOwned(cls)) {
      next.push(cls);
      continue;
    }
    if (target && !placed) {
      next.push(target);
      placed = true;
    }
    if (cls !== target) removedSet.add(cls);
  }
  if (target && !placed) next.push(target);

  const removed = [...removedSet];
  const added = target && !classes.includes(target) ? target : null;

  if (target === null) {
    if (!classes.some(isOwned)) return { kind: "noop" };
    return { kind: "write", next: next.length ? next : undefined, removed, added: null };
  }
  const unchanged = sameList(next, classes) && (form === "list" || (form === "scalar" && classes.length === 1));
  if (unchanged) return { kind: "noop" };
  return { kind: "write", next, removed, added };
}

/**
 * Carry out a plan on a frontmatter object, as `FileManager.processFrontMatter`'s callback receives it.
 * Touches `cssclasses` only (never the legacy `cssclass`); a new property goes at the end.
 */
export function applyPlan(frontmatter: Record<string, unknown>, plan: Plan): void {
  if (plan.kind !== "write") return;
  if (plan.next === undefined) delete frontmatter.cssclasses;
  else frontmatter.cssclasses = [...plan.next];
}
