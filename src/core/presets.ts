// The Composure classes a note can carry (a note style and a width) and the rules for changing a
// note's `cssclasses`. Pure logic: no Obsidian, DOM or file access, so it can be unit-tested in Node.

export const PRESETS = ["technical", "editorial", "portfolio"] as const;
export type Preset = (typeof PRESETS)[number];
/** A note style, or "default" (no style class: follow the vault default), which only the commands offer. */
export type Choice = Preset | "default";

export const PRESET_CLASS: Readonly<Record<Preset, string>> = {
  technical: "composure-technical",
  editorial: "composure-editorial",
  portfolio: "composure-portfolio",
};

/** The only classes this plugin ever adds or removes. Case-sensitive, like CSS classes. */
export const OWNED_CLASSES: ReadonlySet<string> = new Set(Object.values(PRESET_CLASS));

/** When a note carries several Composure classes, the theme shows the first of these (CSS source order). */
export const PRIORITY: readonly Preset[] = ["portfolio", "technical", "editorial"];

/** Editorial unless the theme's vault-wide default says otherwise. */
export const THEME_DEFAULT: Preset = "editorial";

export const isOwned = (cls: string): boolean => OWNED_CLASSES.has(cls);

export const WIDTHS = ["standard", "wide", "full"] as const;
export type Width = (typeof WIDTHS)[number];

export const WIDTH_CLASS: Readonly<Record<Width, string>> = {
  standard: "composure-standard",
  wide: "composure-wide",
  full: "composure-full",
};

/**
 * A family of Composure classes of which a note carries at most one: its note style, or its width.
 * Choosing in one family never touches the other's classes.
 */
export interface Family<K extends string> {
  /** Its name on its button, in tooltips and in notices ("Style", "Width"). */
  readonly name: string;
  readonly keys: readonly K[];
  readonly classOf: Readonly<Record<K, string>>;
  readonly label: Readonly<Record<K, string>>;
  /** The classes this family adds or removes. Case-sensitive, like CSS classes. */
  readonly owned: ReadonlySet<string>;
  /** When a note carries several of the family's classes, the theme applies the first of these. */
  readonly priority: readonly K[];
  /** The theme's default when no vault default is set. */
  readonly themeDefault: K;
  /** "Several … classes" in a conflict line. */
  readonly conflictNoun: string;
}

const family = <K extends string>(f: Omit<Family<K>, "owned">): Family<K> => ({
  ...f,
  owned: new Set(f.keys.map((k) => f.classOf[k])),
});

export const PRESENTATION: Family<Preset> = family({
  name: "Style",
  keys: PRESETS,
  classOf: PRESET_CLASS,
  label: { technical: "Technical", editorial: "Editorial", portfolio: "Portfolio" },
  priority: PRIORITY,
  themeDefault: THEME_DEFAULT,
  conflictNoun: "style",
});

/** Full over Wider over Standard, as the theme's source order (`src/35-presets.css`, Widths). */
export const WIDTH: Family<Width> = family({
  name: "Width",
  keys: WIDTHS,
  classOf: WIDTH_CLASS,
  label: { standard: "Standard", wide: "Wider", full: "Full width" },
  priority: ["full", "wide", "standard"],
  themeDefault: "standard",
  conflictNoun: "width",
});

/**
 * The width each note style opens at when neither the note nor the theme's per-style width setting says
 * otherwise (Composure COM-88): Technical Wider, Editorial and Portfolio Standard. `WIDTH.themeDefault` is
 * Editorial's, the theme's default note style.
 */
export const WIDTH_DEFAULT: Readonly<Record<Preset, Width>> = { technical: "wide", editorial: "standard", portfolio: "standard" };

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

export interface Description<K extends string = Preset> {
  /** The family's class written on the note (the one in effect if there are several), or null. */
  explicit: K | null;
  /** What the note looks like: the explicit choice, or the vault default. */
  effective: K;
  /** More than one different class of the family is present. */
  conflict: boolean;
  /** The distinct classes of the family present, in the note's order. */
  owned: string[];
}

export function describeIn<K extends string>(fam: Family<K>, classes: readonly string[], vaultDefault: K = fam.themeDefault): Description<K> {
  const owned = [...new Set(classes.filter((c) => fam.owned.has(c)))];
  const present = new Set(owned);
  const explicit = fam.priority.find((k) => present.has(fam.classOf[k])) ?? null;
  return { explicit, effective: explicit ?? vaultDefault, conflict: owned.length > 1, owned };
}

export const describe = (classes: readonly string[], vaultDefault: Preset = THEME_DEFAULT): Description =>
  describeIn(PRESENTATION, classes, vaultDefault);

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
 * - "default" removes only the family's classes; the property is deleted when nothing is left.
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
  const target = choice === "default" ? null : fam.classOf[choice];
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

/** `planChangeIn` for the note style. */
export const planChange = (raw: unknown, choice: Choice): Plan => planChangeIn(PRESENTATION, raw, choice);

/**
 * Carry out a plan on a frontmatter object, as `FileManager.processFrontMatter`'s callback receives it.
 * Touches `cssclasses` only (never the legacy `cssclass`); a new property goes at the end.
 */
export function applyPlan(frontmatter: Record<string, unknown>, plan: Plan): void {
  if (plan.kind !== "write") return;
  if (plan.next === undefined) delete frontmatter.cssclasses;
  else frontmatter.cssclasses = [...plan.next];
}
