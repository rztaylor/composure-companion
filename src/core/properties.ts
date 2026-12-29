// Rules for which properties a note shows, turned into a stylesheet.
// Pure logic: no Obsidian, DOM or file access. Display only: nothing here ever changes a note.

/** Always shown: also on the folded line. Shown if not empty: hidden while empty. Never shown: hidden. */
export type PropertyRule = "always" | "if-not-empty" | "never";
export const PROPERTY_RULES: readonly PropertyRule[] = ["always", "if-not-empty", "never"];

export const RULE_LABEL: Readonly<Record<PropertyRule, string>> = {
  always: "Always shown",
  "if-not-empty": "Shown if not empty",
  never: "Never shown",
};

/** One visibility rule: a condition, and what to do with the properties that match it. */
export interface PropertyRuleEntry {
  /** The condition: a property name, where `*` stands for any characters. Saved under this key since the first version. */
  name: string;
  rule: PropertyRule;
}

export interface PropertySettings {
  /** Fold Properties whenever a note opens in a view. */
  foldOnOpen: boolean;
  /** The rule for properties no rule matches. */
  defaultRule: PropertyRule;
  /** The rules as listed; the most specific one that matches a property decides it (see bySpecificity). Conditions match without regard to case, as Obsidian's names do. */
  rules: PropertyRuleEntry[];
}

/** Proposed defaults: properties out of the way, blanks from templates hidden, cssclasses left to the menu. */
export const DEFAULT_PROPERTY_SETTINGS: Readonly<PropertySettings> = Object.freeze({
  foldOnOpen: true,
  defaultRule: "if-not-empty",
  rules: Object.freeze([Object.freeze({ name: "cssclasses", rule: "never" })]) as PropertyRuleEntry[],
});

/** Which of the Properties settings differ from the defaults (the rules as a whole, conditions compared without case). */
export function changedPropertySettings(s: PropertySettings): ("foldOnOpen" | "defaultRule" | "rules")[] {
  const d = DEFAULT_PROPERTY_SETTINGS;
  const norm = (r: PropertyRuleEntry[]) => JSON.stringify(r.map((e) => [e.name.toLowerCase(), e.rule]));
  const out: ("foldOnOpen" | "defaultRule" | "rules")[] = [];
  if (s.foldOnOpen !== d.foldOnOpen) out.push("foldOnOpen");
  if (s.defaultRule !== d.defaultRule) out.push("defaultRule");
  if (norm(s.rules) !== norm(d.rules)) out.push("rules");
  return out;
}

const isRule = (v: unknown): v is PropertyRule => typeof v === "string" && (PROPERTY_RULES as readonly string[]).includes(v);

/**
 * Read saved settings without trusting them: unknown values fall back to the defaults. Rules are a list; an
 * object of name to rule, the format before CCP-37, is read as a list in its saved order.
 */
export function normalizePropertySettings(raw: unknown): PropertySettings {
  const d = DEFAULT_PROPERTY_SETTINGS;
  if (!raw || typeof raw !== "object") return { ...d, rules: d.rules.map((e) => ({ ...e })) };
  const r = raw as Record<string, unknown>;
  let rules: PropertyRuleEntry[] = d.rules.map((e) => ({ ...e }));
  const valid = (name: unknown, rule: unknown): PropertyRuleEntry[] =>
    typeof name === "string" && name.trim() && isRule(rule) ? [{ name, rule }] : [];
  if (Array.isArray(r.rules)) {
    rules = r.rules.flatMap((e) => (e && typeof e === "object" ? valid((e as PropertyRuleEntry).name, (e as PropertyRuleEntry).rule) : []));
  } else if (r.rules && typeof r.rules === "object") {
    rules = Object.entries(r.rules as Record<string, unknown>).flatMap(([name, rule]) => valid(name, rule));
  }
  return {
    foldOnOpen: typeof r.foldOnOpen === "boolean" ? r.foldOnOpen : d.foldOnOpen,
    defaultRule: isRule(r.defaultRule) ? r.defaultRule : d.defaultRule,
    rules,
  };
}

// ---- Conditions -------------------------------------------------------------------------------------

/** A condition's text around its `*`s: one part is a whole property name. Repeated `*` count as one. */
const partsOf = (condition: string): string[] => condition.trim().replace(/\*+/g, "*").split("*");

/** Whether a condition matches a property, without regard to case. An empty condition matches nothing. */
export function matchesCondition(condition: string, key: string): boolean {
  if (!condition.trim()) return false;
  const k = key.toLowerCase();
  const [start, ...rest] = partsOf(condition.toLowerCase()) as [string, ...string[]];
  const end = rest.pop();
  if (end === undefined) return k === start;
  const limit = k.length - end.length;
  if (start.length > limit || !k.startsWith(start) || !k.endsWith(end)) return false;
  let at = start.length;
  for (const part of rest) {
    const found = k.indexOf(part, at);
    if (found < 0 || found + part.length > limit) return false;
    at = found + part.length;
  }
  return true;
}

/** The first rule above rule `i` with the same condition, which decides instead of it; null when there is none. */
export function sameAs(rules: readonly PropertyRuleEntry[], i: number): number | null {
  const key = (e: PropertyRuleEntry) => partsOf(e.name.toLowerCase()).join("*");
  const own = key(rules[i]);
  const above = own ? rules.slice(0, i).findIndex((e) => key(e) === own) : -1;
  return above < 0 ? null : above;
}

/**
 * The rules with the most specific condition first, so that a rule for one property is an exception to a broader
 * one wherever it stands in the list (owner, CCP-56). More specific is more characters other than `*`, then fewer
 * `*`. A condition that matches only some of what another matches always comes before it: it has all the other's
 * characters, and with no more than those it can only have fewer `*`. The list's order settles a tie.
 */
export function bySpecificity(rules: readonly PropertyRuleEntry[]): PropertyRuleEntry[] {
  const size = (e: PropertyRuleEntry) => partsOf(e.name).join("").length;
  return [...rules].sort((a, b) => size(b) - size(a) || partsOf(a.name).length - partsOf(b.name).length);
}

/** The rules to keep: those with a condition, less the space around it. */
export function completeRules(rules: readonly PropertyRuleEntry[]): PropertyRuleEntry[] {
  return rules.flatMap((e) => (e.name.trim() ? [{ name: e.name.trim(), rule: e.rule }] : []));
}

/** The rule that decides a property: the most specific that matches it, or the default. */
export function ruleFor(key: string, settings: PropertySettings): PropertyRule {
  return bySpecificity(settings.rules).find((e) => matchesCondition(e.name, key))?.rule ?? settings.defaultRule;
}

/** A CSS string literal for any property name. */
export function cssString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\a ")}"`;
}

/**
 * A property row whose value is empty, as Obsidian draws each type: text (an empty editable div),
 * number (placeholder showing), checkbox (indeterminate: no value), date and date-time (`is-empty`, on an
 * `input` up to 1.15 and on Obsidian's own `.date-input` from 1.16, CCP-51), and list, tags and aliases
 * (no pill). The list test is a second `:has()` on the row, because a `:has()`
 * inside another is invalid and browsers drop it.
 */
export const EMPTY_VALUE = `:is(${[
  `:has(> .metadata-property-value :is(${[
    ".metadata-input-longtext:empty",
    'input[type="number"]:placeholder-shown',
    'input[data-indeterminate="true"]',
    "input.is-empty",
    ".date-input.is-empty",
  ].join(", ")}))`,
  ":has(> .metadata-property-value > .multi-select-container):not(:has(.multi-select-pill))",
].join(", ")})`;

const NOTE = ":is(.markdown-preview-view, .markdown-source-view)";
const SCOPE = `body:not(.composure-properties-show-all) ${NOTE}`;
const ATTR = "data-property-key";
/**
 * A row that has a name. The row "Add property" inserts has none yet (`data-property-key=""`), and no rule
 * may hide it: Obsidian inserts it empty and unfocused, then focuses its name field, which fails on a row
 * that is not drawn, so the button would seem to do nothing (CCP-47).
 */
const NAMED = `:not([${ATTR}=""])`;

const attr = (op: string, v: string) => `[${ATTR}${op}=${cssString(v)} i]`;

/**
 * The attribute selectors that match a condition exactly, or null when CSS has none: it can test how a name starts
 * and ends and what it contains, but not that one part comes after another, or that two parts do not overlap
 * ("aba" starts with "ab" and ends with "ba", and `ab*ba` does not match it).
 */
function selectorOf(condition: string): string | null {
  const [start, ...rest] = partsOf(condition) as [string, ...string[]];
  const end = rest.pop();
  if (end === undefined) return attr("", start);
  if (rest.length === 1 && !start && !end) return attr("*", rest[0]);
  if (rest.length > 0) return null;
  const a = start.toLowerCase(), b = end.toLowerCase();
  for (let k = 1; k <= Math.min(a.length, b.length); k++) if (a.endsWith(b.slice(0, k))) return null;
  return `${start ? attr("^", start) : ""}${end ? attr("$", end) : ""}` || `[${ATTR}]`;
}

/** Whether a rule has a condition CSS cannot test, so that the stylesheet needs the vault's property names. */
export const needsNames = (settings: PropertySettings): boolean => settings.rules.some((e) => e.name.trim() !== "" && selectorOf(e.name) === null);

/** The rows a condition matches: by its own selector, or by the names among `names` it matches; null when there are none. */
function rowsMatching(condition: string, names: readonly string[]): string | null {
  if (!condition.trim()) return null;
  const sel = selectorOf(condition);
  if (sel !== null) return sel;
  const matched = [...new Set(names.map((n) => n.toLowerCase()))].filter((n) => matchesCondition(condition, n)).sort();
  return matched.length ? `:is(${matched.map((n) => attr("", n)).join(", ")})` : null;
}

/**
 * The rules that match something, each with the selector of the rows it decides: those its condition matches, less
 * those of every rule before it. `settings.rules` are sorted, most specific first.
 */
function decided(settings: PropertySettings, names: readonly string[]): { rule: PropertyRule; row: string }[] {
  const before: string[] = [];
  const out: { rule: PropertyRule; row: string }[] = [];
  for (const e of settings.rules) {
    const sel = rowsMatching(e.name, names);
    if (sel === null) continue;
    out.push({ rule: e.rule, row: `.metadata-property${sel}${before.map((a) => `:not(${a})`).join("")}` });
    before.push(sel);
  }
  return out;
}

/** A row no rule matches, which follows Default visibility. */
const unlisted = (settings: PropertySettings, names: readonly string[]) =>
  `.metadata-property${settings.rules.map((e) => rowsMatching(e.name, names)).filter((s) => s !== null).map((s) => `:not(${s})`).join("")}`;

/**
 * The stylesheet for a set of rules. Every rule sits under `body:not(.composure-properties-show-all)`,
 * so Show all switches them all off. A row being edited is never hidden for being empty, and a new row
 * with no name yet is never hidden at all. `names` are the vault's property names, for the conditions CSS
 * cannot test by itself (see needsNames).
 */
export function propertyStylesheet(saved: PropertySettings, names: readonly string[] = []): string {
  const settings = { ...saved, rules: bySpecificity(saved.rules) };
  const rows = decided(settings, names);
  const byRule = (rule: PropertyRule) => rows.filter((r) => r.rule === rule).map((r) => r.row);
  const blocks: string[] = [];
  const hide = (selectors: string[]) => {
    if (selectors.length) blocks.push(`${selectors.map((s) => `${SCOPE} ${s}`).join(",\n")} {\n  display: none;\n}`);
  };

  // Never shown.
  const never = byRule("never");
  if (settings.defaultRule === "never") never.push(unlisted(settings, names));
  hide(never.map((r) => `${r}${NAMED}`));

  // Shown if not empty.
  const empty = `:not(:focus-within)${EMPTY_VALUE}`;
  const ifNotEmpty = byRule("if-not-empty").map((r) => `${r}${empty}`);
  if (settings.defaultRule === "if-not-empty") ifNotEmpty.push(`${unlisted(settings, names)}${empty}`);
  hide(ifNotEmpty.map((r) => `${r}${NAMED}`));

  // Always shown: the folded block shows these rows (on or under its line) and nothing else.
  const always = byRule("always");
  if (always.length || settings.defaultRule === "always") {
    blocks.push(`${SCOPE} .metadata-container.is-collapsed > .metadata-content {\n  display: block !important;\n}`);
    // The rows go under the heading line and the theme's count (the block's ::after) stays on it: the
    // block is a wrapping row, set through Obsidian's own display variables so that Obsidian can still
    // hide Properties, and in both states (and under Show all) so that the heading never moves.
    blocks.push(
      `${NOTE} .metadata-container {\n  --metadata-display-reading: flex;\n  --metadata-display-editing: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n}`,
      `${NOTE} .metadata-container > :is(.metadata-content, .metadata-error-container) {\n  order: 1;\n  flex-basis: 100%;\n}`,
    );
    // Obsidian hides every row of a folded block; draw them again, then hide those not always shown.
    blocks.push(`${SCOPE} .metadata-container.is-collapsed .metadata-property {\n  display: flex;\n}`);
    const notAlways =
      settings.defaultRule === "always"
        ? rows.filter((r) => r.rule !== "always").map((r) => `.metadata-container.is-collapsed ${r.row}`)
        : [`.metadata-container.is-collapsed .metadata-property:not(:is(${always.map((r) => r.replace(/^\.metadata-property/, "")).join(", ")}))`];
    hide([...notAlways, ".metadata-container.is-collapsed .metadata-add-button"]);
  }
  return blocks.join("\n\n");
}
