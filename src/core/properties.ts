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

/** One visibility rule: a property name, where `*` stands for any characters, and what to do with it. */
export interface PropertyRuleEntry {
  name: string;
  rule: PropertyRule;
}

export interface PropertySettings {
  /** Fold Properties whenever a note opens in a view. */
  foldOnOpen: boolean;
  /** The rule for properties no rule matches. */
  defaultRule: PropertyRule;
  /** Rules in order: the first that matches a property decides it (CCP-37). Names match without regard to case, as Obsidian's do. */
  rules: PropertyRuleEntry[];
}

/** Proposed defaults: properties out of the way, blanks from templates hidden, cssclasses left to the menu. */
export const DEFAULT_PROPERTY_SETTINGS: Readonly<PropertySettings> = Object.freeze({
  foldOnOpen: true,
  defaultRule: "if-not-empty",
  rules: Object.freeze([Object.freeze({ name: "cssclasses", rule: "never" })]) as PropertyRuleEntry[],
});

/** Which of the Properties settings differ from the defaults (the rules as a whole, names compared without case). */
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

// ---- Patterns ---------------------------------------------------------------------------------------

/**
 * A rule name as the parts CSS attribute selectors can test: the whole name, or a start and an end with
 * anything between (`a*`, `*b`, `a*b`, `*`), or a part anywhere (`*c*`). Repeated `*` count as one.
 */
type Pattern = { kind: "exact"; text: string } | { kind: "ends"; start: string; end: string } | { kind: "contains"; text: string };

function parsePattern(name: string): Pattern | string {
  const n = name.trim().replace(/\*+/g, "*");
  if (!n) return "Type a property name.";
  const parts = n.split("*");
  if (parts.length === 1) return { kind: "exact", text: n };
  if (parts.length === 2) {
    const [start, end] = parts as [string, string];
    const a = start.toLowerCase(), b = end.toLowerCase();
    for (let k = 1; k <= Math.min(a.length, b.length); k++) {
      if (a.endsWith(b.slice(0, k))) return `"${start}" and "${end}" share letters where they meet, so a shorter name would match too.`;
    }
    return { kind: "ends", start, end };
  }
  if (parts.length === 3 && parts[0] === "" && parts[2] === "") return { kind: "contains", text: parts[1] };
  return "Use * once (at the start, in the middle or at the end), or at both ends (*draft*).";
}

/** Why a rule name cannot be matched exactly, or null when it can. */
export function patternProblem(name: string): string | null {
  const p = parsePattern(name);
  return typeof p === "string" ? p : null;
}

/** Why the rule at `i` does nothing, or null when it works: no name, a pattern CSS cannot test, or a name an earlier rule has. */
export function ruleProblem(rules: readonly PropertyRuleEntry[], i: number): string | null {
  const key = (e: PropertyRuleEntry) => e.name.trim().replace(/\*+/g, "*").toLowerCase();
  const own = key(rules[i]);
  if (!own) return "Type a property name, or a pattern such as Wibble *.";
  return patternProblem(rules[i].name) ?? (rules.slice(0, i).some((e) => key(e) === own) ? "A rule above has the same name." : null);
}

/** The rules to keep: those with a name, less the space around it. */
export function namedRules(rules: readonly PropertyRuleEntry[]): PropertyRuleEntry[] {
  return rules.flatMap((e) => (e.name.trim() ? [{ name: e.name.trim(), rule: e.rule }] : []));
}

/** Whether a property name matches a rule name, without regard to case. False for a name that cannot be matched. */
export function matchesPattern(name: string, key: string): boolean {
  const p = parsePattern(name);
  if (typeof p === "string") return false;
  const k = key.toLowerCase();
  switch (p.kind) {
    case "exact":
      return k === p.text.toLowerCase();
    case "ends":
      return k.length >= p.start.length + p.end.length && k.startsWith(p.start.toLowerCase()) && k.endsWith(p.end.toLowerCase());
    case "contains":
      return k.includes(p.text.toLowerCase());
  }
}

/** The rule that decides a property: the first that matches it, or the default. */
export function ruleFor(key: string, settings: PropertySettings): PropertyRule {
  return settings.rules.find((e) => matchesPattern(e.name, key))?.rule ?? settings.defaultRule;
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

/** The attribute selectors that match a rule name exactly, or null when it cannot be matched (see patternProblem). */
function patternSelector(name: string): string | null {
  const p = parsePattern(name);
  if (typeof p === "string") return null;
  const at = (op: string, v: string) => `[${ATTR}${op}=${cssString(v)} i]`;
  switch (p.kind) {
    case "exact":
      return at("", p.text);
    case "contains":
      return p.text ? at("*", p.text) : `[${ATTR}]`;
    case "ends":
      return `${p.start ? at("^", p.start) : ""}${p.end ? at("$", p.end) : ""}` || `[${ATTR}]`;
  }
}

/**
 * The rules CSS can match, each with the selector of the rows it decides: its own pattern, less the patterns
 * of every rule above it, so the first matching rule wins.
 */
function decided(settings: PropertySettings): { rule: PropertyRule; row: string }[] {
  const above: string[] = [];
  const out: { rule: PropertyRule; row: string }[] = [];
  for (const e of settings.rules) {
    const sel = patternSelector(e.name);
    if (sel === null) continue;
    out.push({ rule: e.rule, row: `.metadata-property${sel}${above.map((a) => `:not(${a})`).join("")}` });
    above.push(sel);
  }
  return out;
}

/** A row no rule matches, which follows Default visibility. */
const unlisted = (settings: PropertySettings) =>
  `.metadata-property${settings.rules.map((e) => patternSelector(e.name)).filter((s) => s !== null).map((s) => `:not(${s})`).join("")}`;

/**
 * The stylesheet for a set of rules. Every rule sits under `body:not(.composure-properties-show-all)`,
 * so Show all switches them all off. A row being edited is never hidden for being empty, and a new row
 * with no name yet is never hidden at all.
 */
export function propertyStylesheet(settings: PropertySettings): string {
  const rows = decided(settings);
  const byRule = (rule: PropertyRule) => rows.filter((r) => r.rule === rule).map((r) => r.row);
  const blocks: string[] = [];
  const hide = (selectors: string[]) => {
    if (selectors.length) blocks.push(`${selectors.map((s) => `${SCOPE} ${s}`).join(",\n")} {\n  display: none;\n}`);
  };

  // Never shown.
  const never = byRule("never");
  if (settings.defaultRule === "never") never.push(unlisted(settings));
  hide(never.map((r) => `${r}${NAMED}`));

  // Shown if not empty.
  const empty = `:not(:focus-within)${EMPTY_VALUE}`;
  const ifNotEmpty = byRule("if-not-empty").map((r) => `${r}${empty}`);
  if (settings.defaultRule === "if-not-empty") ifNotEmpty.push(`${unlisted(settings)}${empty}`);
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
