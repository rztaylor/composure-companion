// Finding Composure classes that do nothing (a typo, the wrong case, the legacy `cssclass` property) or that
// conflict, and planning their repair. Pure logic, like presets.ts: no Obsidian, DOM or file access.

import { describeIn, parseCssClasses, PRESENTATION, PROPERTIES, WIDTH, type Family } from "./presets.ts";
import { OFF_CLASS, OPT_OUT_CLASS, TOGGLE_CLASS, TOGGLES } from "./toggles.ts";

/** The families of which a note carries at most one class; the table and embed classes combine freely. */
const FAMILIES: ReadonlyArray<Family<string>> = [PRESENTATION, WIDTH, PROPERTIES];

/** Every class the theme reads on a note. */
export const NOTE_CLASSES: readonly string[] = [...FAMILIES.flatMap((f) => [...f.owned]), ...TOGGLES.map((t) => TOGGLE_CLASS[t]), ...Object.values(OPT_OUT_CLASS), ...Object.values(OFF_CLASS)];
const KNOWN: ReadonlySet<string> = new Set(NOTE_CLASSES);

/** Names people write from the menus' labels, too far from the class for the spelling test. */
const ALIASES: ReadonlyMap<string, string> = new Map(Object.entries({
  "composure-full-width": WIDTH.classOf.full!,
  "composure-fullwidth": WIDTH.classOf.full!,
  "composure-row-numbers": TOGGLE_CLASS.numbers,
  "composure-table-row-numbers": TOGGLE_CLASS.numbers,
  "composure-striped": TOGGLE_CLASS.striped,
  "composure-gridlines": TOGGLE_CLASS.grid,
  "composure-table-gridlines": TOGGLE_CLASS.grid,
  "composure-seamless": TOGGLE_CLASS.seamless,
}));

/** Edits (insert, delete, replace, swap two neighbours) between two names. */
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, d[i - 2][j - 2] + 1);
      d[i][j] = best;
    }
  }
  return d[a.length][b.length];
}

/** Two slips are allowed in a class whose last word is long; in a short one ("wide") they would make another word. */
const allowed = (cls: string): number => (cls.length - cls.lastIndexOf("-") - 1 >= 8 ? 2 : 1);

/**
 * The Composure class `written` was meant to be, or null when it is one already, or is not close enough to exactly
 * one of them to say. An unrelated class that merely starts with "composure" is null.
 */
export function intendedClass(written: string): string | null {
  if (KNOWN.has(written)) return null;
  const name = written.trim().toLowerCase().replace(/[\s_-]+/g, "-").replace(/-(table|embed)s-/, "-$1-");
  if (KNOWN.has(name)) return name;
  const alias = ALIASES.get(name);
  if (alias) return alias;
  const close = NOTE_CLASSES.map((cls) => ({ cls, d: editDistance(name, cls) })).filter(({ cls, d }) => d <= allowed(cls));
  const best = Math.min(...close.map((c) => c.d));
  const nearest = close.filter((c) => c.d === best);
  return nearest.length === 1 ? nearest[0].cls : null;
}

export interface Finding {
  /** Names the finding and its fix, so a fix chosen on screen is applied only if the note still needs exactly it. */
  id: string;
  /**
   * `name`: a class in `cssclasses` that is not quite a Composure class. `conflict`: several of one family.
   * `text`: several classes in one text value, which Obsidian ignores. `legacy`: a class in `cssclass`.
   */
  kind: "name" | "conflict" | "text" | "legacy";
  problem: string;
  fix: string;
  /** The class as written (`name`, `legacy`). */
  written?: string;
  /** What replaces it, or null to remove it because the note already has that class or another of its family. */
  becomes?: string | null;
  /** The classes a conflict's fix removes. */
  remove?: string[];
}

export type Check = { ok: true; findings: Finding[] } | { ok: false; reason: string };

/** The classes in a legacy `cssclass` value; null for a value that is not text or a list of text. */
function legacyClasses(raw: unknown): string[] | null {
  if (typeof raw === "string") return raw.split(/[\s,]+/).filter(Boolean);
  if (Array.isArray(raw) && raw.every((v): v is string => typeof v === "string")) return [...raw];
  return null;
}

/** What is wrong with a note's Composure classes, each problem with its fix. Changes nothing. */
export function checkClasses(frontmatter: Readonly<Record<string, unknown>> | null | undefined): Check {
  const parsed = parseCssClasses(frontmatter?.cssclasses);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };
  const { classes } = parsed;
  const findings: Finding[] = [];
  const add = (f: Omit<Finding, "id">) => {
    const id = `${f.kind}|${f.written ?? ""}|${f.fix}`;
    if (!findings.some((x) => x.id === id)) findings.push({ id, ...f });
  };

  // What the note has, and will have once the fixes above are made: a fix never adds a second class of a family.
  const has = new Set(classes.filter((c) => KNOWN.has(c)));
  const settle = (cls: string): { becomes: string | null; because: string } => {
    const fam = FAMILIES.find((f) => f.owned.has(cls));
    const there = has.has(cls) ? cls : fam && [...has].find((c) => fam.owned.has(c));
    if (there) return { becomes: null, because: `the note already has ${there}` };
    has.add(cls);
    return { becomes: cls, because: "" };
  };

  if (parsed.form === "scalar" && classes.length > 1 && classes.some((c) => KNOWN.has(c) || intendedClass(c))) {
    add({ kind: "text", problem: "Obsidian ignores several classes in one text value", fix: "Write them as a list" });
  }
  for (const fam of FAMILIES) {
    const d = describeIn(fam, classes);
    if (!d.conflict || d.explicit === null) continue;
    const keep = fam.classOf[d.explicit]!;
    const remove = d.owned.filter((c) => c !== keep);
    add({
      kind: "conflict",
      problem: `Several ${fam.conflictNoun} classes: ${fam.label[d.explicit]} is in effect`,
      fix: `Keep ${keep} and remove ${remove.join(" and ")}`,
      remove,
    });
  }
  for (const written of new Set(classes)) {
    const cls = intendedClass(written);
    if (cls === null) continue;
    const { becomes, because } = settle(cls);
    add({
      kind: "name",
      problem: written.toLowerCase() === cls ? `“${written}” does nothing: class names are case-sensitive` : `“${written}” does nothing: no such class`,
      fix: becomes ? `Change it to ${becomes}` : `Remove it: ${because}`,
      written,
      becomes,
    });
  }
  for (const written of new Set(legacyClasses(frontmatter?.cssclass) ?? [])) {
    const cls = KNOWN.has(written) ? written : intendedClass(written);
    if (cls === null) continue;
    const { becomes, because } = settle(cls);
    add({
      kind: "legacy",
      problem: `“${written}” does nothing: it is in cssclass, which Obsidian ignores`,
      fix: becomes ? `Move it to cssclasses${becomes === written ? "" : ` as ${becomes}`}` : `Remove it from cssclass: ${because}`,
      written,
      becomes,
    });
  }
  return { ok: true, findings };
}

/** The greyed line in the menus: a class that does nothing, or how many; null when there is none. */
export function checkHint(check: Check): string | null {
  const idle = check.ok ? check.findings.filter((f) => f.kind === "name" || f.kind === "legacy") : [];
  if (idle.length === 0) return null;
  return idle.length === 1 ? `“${idle[0].written}” does nothing` : `${idle.length} Composure classes do nothing`;
}

export type RepairPlan =
  | { kind: "noop" }
  /** `cssclasses` undefined means: delete the property. `cssclass` is absent when that property is left alone. */
  | { kind: "write"; fixed: number; cssclasses: string[] | undefined; cssclass?: { value: unknown } }
  | { kind: "refuse"; reason: string };

/**
 * Plan one write that makes the fixes with these ids. The note is checked again, so a fix it no longer needs is left
 * out. Every class outside the chosen fixes keeps its place, case and duplicates; in `cssclass` too, which is deleted
 * only when a fix leaves it empty.
 */
export function planRepair(frontmatter: Readonly<Record<string, unknown>>, ids: ReadonlySet<string>): RepairPlan {
  const check = checkClasses(frontmatter);
  if (!check.ok) return { kind: "refuse", reason: check.reason };
  const chosen = check.findings.filter((f) => ids.has(f.id));
  if (chosen.length === 0) return { kind: "noop" };

  const parsed = parseCssClasses(frontmatter.cssclasses);
  let next = parsed.ok ? parsed.classes : [];
  const moved: string[] = [];
  const gone = new Set<string>();
  for (const f of chosen) {
    if (f.kind === "conflict") next = next.filter((c) => !f.remove!.includes(c));
    if (f.kind === "name") {
      let placed = false;
      next = next.flatMap((c) => {
        if (c !== f.written) return [c];
        if (!f.becomes || placed) return [];
        placed = true;
        return [f.becomes];
      });
    }
    if (f.kind === "legacy") {
      gone.add(f.written!);
      if (f.becomes) moved.push(f.becomes);
    }
  }
  next = [...next, ...moved];

  const plan: RepairPlan = { kind: "write", fixed: chosen.length, cssclasses: next.length ? next : undefined };
  if (gone.size) {
    const raw = frontmatter.cssclass;
    const left = (legacyClasses(raw) ?? []).filter((c) => !gone.has(c));
    const text = typeof raw === "string" ? left.join(raw.includes(",") ? ", " : " ") : left;
    plan.cssclass = { value: left.length ? text : undefined };
  }
  return plan;
}

/** Carry out a repair on a frontmatter object, as `processFrontMatter`'s callback receives it. */
export function applyRepair(frontmatter: Record<string, unknown>, plan: RepairPlan): void {
  if (plan.kind !== "write") return;
  if (plan.cssclasses) frontmatter.cssclasses = [...plan.cssclasses];
  // An empty property the fixes did not touch stays as it is.
  else if (parseHasClasses(frontmatter.cssclasses)) delete frontmatter.cssclasses;
  if (!plan.cssclass) return;
  if (plan.cssclass.value === undefined) delete frontmatter.cssclass;
  else frontmatter.cssclass = plan.cssclass.value;
}

const parseHasClasses = (raw: unknown): boolean => {
  const p = parseCssClasses(raw);
  return p.ok && p.classes.length > 0;
};

export const NOTHING_TO_FIX = "Nothing to fix in this note's Composure classes";

/** The notice after the panel's Apply. */
export function repairMessage(plan: RepairPlan): string {
  switch (plan.kind) {
    case "refuse":
      return plan.reason;
    case "noop":
      return "Composure classes: nothing changed";
    case "write":
      return `Composure classes: ${plan.fixed === 1 ? "1 problem" : `${plan.fixed} problems`} fixed`;
  }
}

/** Whether a note's text opens with properties that are not blank. Used to tell unreadable YAML from none at all. */
export function hasFrontmatter(text: string): boolean {
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trimEnd() !== "---") return false;
  const end = lines.findIndex((l, i) => i > 0 && l.trimEnd() === "---");
  return end > 0 && lines.slice(1, end).some((l) => l.trim() !== "");
}
