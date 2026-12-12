// The Composure presentations and the rules for changing a note's `cssclasses`.
// Pure logic: no Obsidian, DOM or file access, so it can be unit-tested in Node.

export const PRESETS = ["technical", "editorial", "portfolio"] as const;
export type Preset = (typeof PRESETS)[number];
/** What a person can pick: a presentation, or "Use default" (no Composure class). */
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

const presetOf = (cls: string): Preset | undefined => PRESETS.find((p) => PRESET_CLASS[p] === cls);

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

export interface Description {
  /** The Composure class written on the note (the one in effect if there are several), or null. */
  explicit: Preset | null;
  /** What the note looks like: the explicit choice, or the vault default. */
  effective: Preset;
  /** More than one different Composure class is present. */
  conflict: boolean;
  /** The distinct Composure classes present, in the note's order. */
  owned: string[];
}

export function describe(classes: readonly string[], vaultDefault: Preset = THEME_DEFAULT): Description {
  const owned = [...new Set(classes.filter(isOwned))];
  const present = new Set(owned.map((c) => presetOf(c)));
  const explicit = PRIORITY.find((p) => present.has(p)) ?? null;
  return { explicit, effective: explicit ?? vaultDefault, conflict: owned.length > 1, owned };
}

export type Plan =
  | { kind: "noop" }
  /** `next` undefined means: delete the property. `added` is null when the chosen class was already there. */
  | { kind: "write"; next: string[] | undefined; removed: string[]; added: string | null }
  | { kind: "refuse"; reason: string };

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * Decide what writing `choice` does to a `cssclasses` value.
 * - A presentation replaces every Composure class with exactly one, at the place of the first Composure
 *   class (appended if there was none). Unrelated classes keep their order, duplicates and case.
 * - "default" removes only Composure classes; the property is deleted when nothing is left.
 * - Nothing to change is a no-op, also for an empty property. A scalar with several classes is
 *   rewritten as a list (Obsidian ignores such a scalar) unless "default" finds nothing to remove.
 */
export function planChange(raw: unknown, choice: Choice): Plan {
  const parsed = parseCssClasses(raw);
  if (!parsed.ok) return { kind: "refuse", reason: parsed.reason };
  const { classes, form } = parsed;

  const removedSet = new Set<string>();
  const next: string[] = [];
  const target = choice === "default" ? null : PRESET_CLASS[choice];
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
