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

export interface PropertySettings {
  /** Fold Properties whenever a note opens in a view. */
  foldOnOpen: boolean;
  /** The rule for properties without one of their own. */
  defaultRule: PropertyRule;
  /** Rules by property name. Obsidian treats names without regard to case; so do these. */
  rules: Record<string, PropertyRule>;
}

/** Proposed defaults: properties out of the way, blanks from templates hidden, cssclasses left to the menu. */
export const DEFAULT_PROPERTY_SETTINGS: Readonly<PropertySettings> = Object.freeze({
  foldOnOpen: true,
  defaultRule: "if-not-empty",
  rules: Object.freeze({ cssclasses: "never" }) as Record<string, PropertyRule>,
});

/** Which of the Properties settings differ from the defaults (the rules as a whole, names compared without case). */
export function changedPropertySettings(s: PropertySettings): ("foldOnOpen" | "defaultRule" | "rules")[] {
  const d = DEFAULT_PROPERTY_SETTINGS;
  const norm = (r: Record<string, PropertyRule>) => JSON.stringify(Object.entries(r).map(([k, v]) => [k.toLowerCase(), v]).sort());
  const out: ("foldOnOpen" | "defaultRule" | "rules")[] = [];
  if (s.foldOnOpen !== d.foldOnOpen) out.push("foldOnOpen");
  if (s.defaultRule !== d.defaultRule) out.push("defaultRule");
  if (norm(s.rules) !== norm(d.rules)) out.push("rules");
  return out;
}

const isRule = (v: unknown): v is PropertyRule => typeof v === "string" && (PROPERTY_RULES as readonly string[]).includes(v);

/** Read saved settings without trusting them: unknown values fall back to the defaults. */
export function normalizePropertySettings(raw: unknown): PropertySettings {
  const d = DEFAULT_PROPERTY_SETTINGS;
  if (!raw || typeof raw !== "object") return { ...d, rules: { ...d.rules } };
  const r = raw as Record<string, unknown>;
  let rules: Record<string, PropertyRule> = { ...d.rules };
  if (r.rules && typeof r.rules === "object" && !Array.isArray(r.rules)) {
    rules = {};
    for (const [key, value] of Object.entries(r.rules as Record<string, unknown>)) {
      if (key.trim() && isRule(value)) rules[key] = value;
    }
  }
  return {
    foldOnOpen: typeof r.foldOnOpen === "boolean" ? r.foldOnOpen : d.foldOnOpen,
    defaultRule: isRule(r.defaultRule) ? r.defaultRule : d.defaultRule,
    rules,
  };
}

export function ruleFor(key: string, settings: PropertySettings): PropertyRule {
  const lower = key.toLowerCase();
  for (const [name, rule] of Object.entries(settings.rules)) {
    if (name.toLowerCase() === lower) return rule;
  }
  return settings.defaultRule;
}

/** A CSS string literal for any property name. */
export function cssString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\a ")}"`;
}

/**
 * A property row whose value is empty, as Obsidian 1.15.1 draws each type: text (an empty editable div),
 * number (placeholder showing), checkbox (indeterminate: no value), date and date-time (`is-empty`), and
 * list, tags and aliases (no pill). The list test is a second `:has()` on the row, because a `:has()`
 * inside another is invalid and browsers drop it.
 */
export const EMPTY_VALUE = `:is(${[
  `:has(> .metadata-property-value :is(${[
    ".metadata-input-longtext:empty",
    'input[type="number"]:placeholder-shown',
    'input[data-indeterminate="true"]',
    "input.is-empty",
  ].join(", ")}))`,
  ":has(> .metadata-property-value > .multi-select-container):not(:has(.multi-select-pill))",
].join(", ")})`;

const NOTE = ":is(.markdown-preview-view, .markdown-source-view)";
const SCOPE = `body:not(.composure-properties-show-all) ${NOTE}`;
const key = (name: string) => `[data-property-key=${cssString(name)} i]`;
const row = (name: string) => `.metadata-property${key(name)}`;
/** A row for a property without a rule of its own. */
const unlisted = (settings: PropertySettings) =>
  `.metadata-property${Object.keys(settings.rules).map((n) => `:not(${key(n)})`).join("")}`;

/**
 * The stylesheet for a set of rules. Every rule sits under `body:not(.composure-properties-show-all)`,
 * so Show all switches them all off. A row being edited is never hidden for being empty.
 */
export function propertyStylesheet(settings: PropertySettings): string {
  const names = Object.keys(settings.rules);
  const byRule = (rule: PropertyRule) => names.filter((n) => settings.rules[n] === rule);
  const blocks: string[] = [];
  const hide = (selectors: string[]) => {
    if (selectors.length) blocks.push(`${selectors.map((s) => `${SCOPE} ${s}`).join(",\n")} {\n  display: none;\n}`);
  };

  // Never shown.
  const never = byRule("never").map(row);
  if (settings.defaultRule === "never") never.push(unlisted(settings));
  hide(never);

  // Shown if not empty.
  const empty = `:not(:focus-within)${EMPTY_VALUE}`;
  const ifNotEmpty = byRule("if-not-empty").map((n) => `${row(n)}${empty}`);
  if (settings.defaultRule === "if-not-empty") ifNotEmpty.push(`${unlisted(settings)}${empty}`);
  hide(ifNotEmpty);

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
        ? names.filter((n) => settings.rules[n] !== "always").map((n) => `.metadata-container.is-collapsed ${row(n)}`)
        : [`.metadata-container.is-collapsed .metadata-property${always.map((n) => `:not(${key(n)})`).join("")}`];
    hide([...notAlways, ".metadata-container.is-collapsed .metadata-add-button"]);
  }
  return blocks.join("\n\n");
}
