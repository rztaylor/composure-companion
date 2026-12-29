import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PROPERTY_SETTINGS,
  changedPropertySettings,
  EMPTY_VALUE,
  cssString,
  normalizePropertySettings,
  propertyStylesheet,
  ruleFor,
  completeRules,
  bySpecificity,
  sameAs,
  matchesCondition,
  needsNames,
  type PropertyRule,
  type PropertyRuleEntry,
  type PropertySettings,
} from "../src/core/properties.ts";

type Over = Omit<Partial<PropertySettings>, "rules"> & { rules?: Record<string, PropertyRule> | PropertyRuleEntry[] };
/** Settings with `over`; rules may be given as an object, in order, for brevity. */
const settings = (over: Over = {}): PropertySettings => ({
  ...DEFAULT_PROPERTY_SETTINGS,
  ...over,
  rules: over.rules === undefined ? [...DEFAULT_PROPERTY_SETTINGS.rules] : Array.isArray(over.rules) ? over.rules : Object.entries(over.rules).map(([name, rule]) => ({ name, rule })),
});

test("defaults: fold on open, hide empty properties, never show cssclasses", () => {
  assert.equal(DEFAULT_PROPERTY_SETTINGS.foldOnOpen, true);
  assert.equal(DEFAULT_PROPERTY_SETTINGS.defaultRule, "if-not-empty");
  assert.deepEqual(DEFAULT_PROPERTY_SETTINGS.rules, [{ name: "cssclasses", rule: "never" }]);
});

test("a listed property uses its rule, matched without regard to case; others use the default", () => {
  const s = settings({ rules: { Status: "always", cssclasses: "never" }, defaultRule: "if-not-empty" });
  assert.equal(ruleFor("status", s), "always");
  assert.equal(ruleFor("STATUS", s), "always");
  assert.equal(ruleFor("cssclasses", s), "never");
  assert.equal(ruleFor("tags", s), "if-not-empty");
});

test("saved settings are read defensively", () => {
  assert.deepEqual(normalizePropertySettings(undefined), DEFAULT_PROPERTY_SETTINGS);
  assert.deepEqual(normalizePropertySettings(null), DEFAULT_PROPERTY_SETTINGS);
  const n = normalizePropertySettings({ foldOnOpen: false, defaultRule: "bogus", rules: { a: "always", b: "weird", "": "never", c: 3 } });
  assert.equal(n.foldOnOpen, false);
  assert.equal(n.defaultRule, "if-not-empty");
  assert.deepEqual(n.rules, [{ name: "a", rule: "always" }]);
  // A saved empty rule list stays empty (the person removed the cssclasses rule).
  assert.deepEqual(normalizePropertySettings({ rules: {} }).rules, []);
  assert.deepEqual(normalizePropertySettings({ rules: [] }).rules, []);
  // The list format: bad entries dropped, order kept.
  const list = normalizePropertySettings({ rules: [{ name: "b", rule: "never" }, { name: "", rule: "never" }, { name: "x", rule: "odd" }, "junk", { name: "a", rule: "always" }] });
  assert.deepEqual(list.rules, [{ name: "b", rule: "never" }, { name: "a", rule: "always" }]);
});

test("rules saved in the old format load in their saved order, with the same effect", () => {
  const old = { status: "always", "Due date": "never", cssclasses: "never" };
  const n = normalizePropertySettings({ rules: old });
  assert.deepEqual(n.rules.map((r) => r.name), ["status", "Due date", "cssclasses"]);
  for (const key of ["status", "due date", "cssclasses", "tags"]) assert.equal(ruleFor(key, n), (old as Record<string, string>)[Object.keys(old).find((k) => k.toLowerCase() === key) ?? ""] ?? n.defaultRule, key);
});

test("CSS strings escape quotes, backslashes and line breaks", () => {
  assert.equal(cssString("plain"), '"plain"');
  assert.equal(cssString('say "hi"'), '"say \\"hi\\""');
  assert.equal(cssString("a\\b"), '"a\\\\b"');
  assert.equal(cssString("line\nbreak"), '"line\\a break"');
});

test("the empty-value selector covers every property type Obsidian draws", () => {
  for (const part of [
    ".metadata-input-longtext:empty",
    ":has(> .metadata-property-value > .multi-select-container):not(:has(.multi-select-pill))",
    'input[type="number"]:placeholder-shown',
    'input[data-indeterminate="true"]',
    // Dates: an input up to Obsidian 1.15, Obsidian's own date field from 1.16 (CCP-51).
    "input.is-empty",
    ".date-input.is-empty",
  ]) {
    assert.ok(EMPTY_VALUE.includes(part), part);
  }
});

/** Every `:has(...)` argument in a selector (balanced parentheses). */
function hasArguments(selector: string): string[] {
  const found: string[] = [];
  for (let i = selector.indexOf(":has("); i !== -1; i = selector.indexOf(":has(", i + 1)) {
    let depth = 0;
    for (let j = i + 4; j < selector.length; j++) {
      if (selector[j] === "(") depth++;
      else if (selector[j] === ")" && --depth === 0) {
        found.push(selector.slice(i + 5, j));
        break;
      }
    }
  }
  return found;
}

test("no :has() sits inside another, which browsers drop", () => {
  const all = propertyStylesheet(settings({ rules: { a: "never", b: "if-not-empty", c: "always" } }));
  for (const arg of hasArguments(all)) assert.ok(!arg.includes(":has("), arg);
});

const css = (over: Over = {}) => propertyStylesheet(settings(over));

test("every rule that hides or shows a row is switched off by Show all", () => {
  const out = css({ rules: { a: "never", b: "always" } });
  // Only the layout of the heading line stays, so that the heading does not move when Show all changes.
  for (const block of out.split("}").filter((b) => b.includes("{") && !b.includes("--metadata-display") && !b.includes("flex-basis"))) {
    assert.match(block, /body:not\(\.composure-properties-show-all\)/, block);
  }
});

test("Never shown hides the property, open or folded", () => {
  const out = css({ rules: { secret: "never" } });
  assert.match(out, /\.metadata-property\[data-property-key="secret" i\]:not\(\[data-property-key=""\]\)\s*\{\s*display: none/);
});

test("Shown if not empty hides empty values, but never while the row is being edited", () => {
  const out = css({ defaultRule: "if-not-empty", rules: {} });
  assert.ok(out.includes(`.metadata-property:not(:focus-within)${EMPTY_VALUE}`), out);
  // Listed properties with another rule are excluded from the default.
  const listed = css({ defaultRule: "if-not-empty", rules: { keep: "always" } });
  assert.match(listed, /:not\(\[data-property-key="keep" i\]\)/);
});

test("Always shown properties stay visible on the folded line; the others and Add property are hidden there", () => {
  const out = css({ rules: { status: "always" } });
  assert.match(out, /\.metadata-container\.is-collapsed > \.metadata-content\s*\{\s*display: block !important/);
  assert.ok(out.includes(`.metadata-container.is-collapsed .metadata-property:not(:is([data-property-key="status" i]))`), out);
  assert.match(out, /\.metadata-container\.is-collapsed \.metadata-add-button/);
  // Obsidian hides every row of a folded block, so the always-shown rows are drawn again.
  assert.match(out, /\.metadata-container\.is-collapsed \.metadata-property\s*\{\s*display: flex/);
  // The theme's count (the block's ::after) stays on the heading line, above the rows: the block becomes a
  // wrapping row through Obsidian's own display variables, so Obsidian can still hide Properties.
  assert.match(out, /\.metadata-container \{\s*--metadata-display-reading: flex;\s*--metadata-display-editing: flex;/);
  assert.match(out, /\.metadata-container > :is\(\.metadata-content, \.metadata-error-container\) \{\s*order: 1;\s*flex-basis: 100%/);
  assert.doesNotMatch(out, /\.metadata-container\s*\{[^}]*display: flex/);
});

test("the unnamed row Add property inserts is never hidden, whatever the rules", () => {
  // Obsidian inserts it empty and unfocused, then focuses its name field; hidden, that focus fails (CCP-47).
  const unnamed = ':not([data-property-key=""])';
  for (const defaultRule of ["if-not-empty", "never"] as const) {
    const out = css({ defaultRule, rules: [{ name: "*", rule: "never" }, { name: "x*", rule: "if-not-empty" }, { name: "plain", rule: "never" }] });
    const hiding = out.split("}").filter((b) => b.includes("display: none") && !b.includes("is-collapsed"));
    assert.ok(hiding.length > 0);
    for (const block of hiding) {
      for (const selector of block.split("{")[0]!.split(",\n")) assert.ok(selector.trim().endsWith(unnamed), selector);
    }
  }
});

test("with nothing always shown, folding stays Obsidian's", () => {
  const out = css({ defaultRule: "if-not-empty", rules: { cssclasses: "never" } });
  assert.doesNotMatch(out, /is-collapsed/);
});

test("default Never shown hides every unlisted property", () => {
  const out = css({ defaultRule: "never", rules: { title: "always" } });
  assert.match(out, /\.metadata-property:not\(\[data-property-key="title" i\]\):not\(\[data-property-key=""\]\)\s*\{\s*display: none/);
});

test("default Always shown keeps everything on the folded line except listed exceptions", () => {
  const out = css({ defaultRule: "always", rules: { cssclasses: "never" } });
  assert.match(out, /is-collapsed > \.metadata-content/);
  assert.match(out, /\.metadata-container\.is-collapsed \.metadata-property\[data-property-key="cssclasses" i\]/);
});

test("every rule is scoped to notes", () => {
  const out = css({ defaultRule: "if-not-empty", rules: { a: "always", b: "never" } });
  for (const block of out.split("}").filter((b) => b.includes("{"))) {
    assert.match(block, /:is\(\.markdown-preview-view, \.markdown-source-view\)/, block);
  }
});

test("Always shown for everything hides no property", () => {
  // Always shown with no exceptions would keep every property on the folded line; nothing is hidden.
  assert.doesNotMatch(css({ defaultRule: "always", rules: {} }), /\.metadata-property(?![-\w])[^{]*\{\s*display: none/);
});

test("the Properties group names what differs from the defaults", () => {
  assert.deepEqual(changedPropertySettings(normalizePropertySettings(undefined)), []);
  assert.deepEqual(changedPropertySettings({ ...DEFAULT_PROPERTY_SETTINGS, foldOnOpen: false }), ["foldOnOpen"]);
  assert.deepEqual(changedPropertySettings({ ...DEFAULT_PROPERTY_SETTINGS, rules: [{ name: "CSSClasses", rule: "never" }] }), []);
  assert.deepEqual(changedPropertySettings({ foldOnOpen: true, defaultRule: "always", rules: [{ name: "status", rule: "always" }] }), ["defaultRule", "rules"]);
});


// ---- Conditions and order (CCP-37) --------------------------------------------------------------------

test("* matches any characters, including none; without it a rule matches the exact name; case is ignored", () => {
  const yes = (p: string, k: string) => assert.equal(matchesCondition(p, k), true, `${p} ~ ${k}`);
  const no = (p: string, k: string) => assert.equal(matchesCondition(p, k), false, `${p} !~ ${k}`);
  yes("status", "Status");
  no("status", "status2");
  yes("Wibble *", "wibble size");
  yes("Wibble *", "Wibble ");
  no("Wibble *", "Wibble");
  yes("* date", "due date");
  no("* date", "dates");
  yes("*draft*", "is draft copy");
  yes("*draft*", "draft");
  yes("a*z", "az");
  yes("a*z", "a to z");
  no("a*z", "a to y");
  yes("*", "anything");
  yes("**", "anything");
  no("  ", "");
  // Any number of *, with the parts in order and none sharing letters (CCP-56).
  yes("a*b*c", "a to b to c");
  yes("a*b*c", "abc");
  no("a*b*c", "a to c");
  yes("*start*date*", "The start of a date");
  no("*start*date*", "date of start");
  no("ab*ba", "aba");
  yes("ab*ba", "abba");
  no("Wibble*b*date", "Wibble date");
  yes("Wibble*b*date", "Wibble big date");
  no("*aa*aa*", "aaa");
});

test("the most specific matching rule decides, in whatever order the rules stand", () => {
  const rules: PropertyRuleEntry[] = [{ name: "Wibble *", rule: "never" }, { name: "Wibble date", rule: "always" }];
  const s = settings({ defaultRule: "if-not-empty", rules });
  const reversed = settings({ defaultRule: "if-not-empty", rules: [...rules].reverse() });
  for (const x of [s, reversed]) {
    assert.equal(ruleFor("Wibble date", x), "always");
    assert.equal(ruleFor("Wibble size", x), "never");
    assert.equal(ruleFor("tags", x), "if-not-empty");
  }
  assert.equal(propertyStylesheet(s), propertyStylesheet(reversed));
  // In the stylesheet the broader rule's rows leave out the narrower rule's.
  const out = propertyStylesheet(s);
  assert.match(out, /\.metadata-property\[data-property-key\^="Wibble " i\]:not\(\[data-property-key="Wibble date" i\]\):not\(\[data-property-key=""\]\)\s*\{\s*display: none/);
  // The always-shown rows on the folded line are those the narrower rule decides.
  assert.ok(out.includes(`.metadata-container.is-collapsed .metadata-property:not(:is([data-property-key="Wibble date" i]))`), out);
});

test("each pattern becomes the attribute selectors that match it exactly", () => {
  const out = (name: string) => propertyStylesheet(settings({ defaultRule: "if-not-empty", rules: [{ name, rule: "never" }] }));
  assert.ok(out("status").includes(`.metadata-property[data-property-key="status" i]`));
  assert.ok(out("Wibble *").includes(`.metadata-property[data-property-key^="Wibble " i]`));
  assert.ok(out("* date").includes(`.metadata-property[data-property-key$=" date" i]`));
  assert.ok(out("*draft*").includes(`.metadata-property[data-property-key*="draft" i]`));
  assert.ok(out("a*z").includes(`.metadata-property[data-property-key^="a" i][data-property-key$="z" i]`));
  assert.ok(out("*").includes(`.metadata-property[data-property-key]`));
  // Quotes, backslashes and spaces are escaped inside the string.
  assert.ok(out('say "hi" \\ *').includes(`[data-property-key^="say \\"hi\\" \\\\ " i]`), out('say "hi" \\ *'));
});

test("a condition CSS cannot test is matched against the vault's property names", () => {
  const names = ["A big cat", "a cat", "Abc", "abc", 'a "b" c', "tags"];
  const s = (name: string) => settings({ rules: [{ name, rule: "never" }, { name: "a cat", rule: "always" }] });
  for (const c of ["a*b*c", "*a*b*", "ab*ba", "a * b * c"]) assert.equal(needsNames(s(c)), true, c);
  for (const c of ["status", "a*", "*a", "a*z", "*a*", "*", "**a**", "", " "]) assert.equal(needsNames(s(c)), false, c);
  const out = propertyStylesheet(s("a*b*c"), names);
  const matched = `:is([data-property-key="a \\"b\\" c" i], [data-property-key="abc" i])`;
  assert.ok(out.includes(`.metadata-property${matched}:not([data-property-key="a cat" i]):not([data-property-key=""])`), out);
  assert.ok(out.includes(`:not([data-property-key="a cat" i]):not(${matched})`), "Default visibility leaves them alone");
  // No such property in the vault: the rule adds nothing, and the others work.
  const none = propertyStylesheet(s("a*b*c"), ["tags"]);
  assert.doesNotMatch(none, /:is\(\)|:not\(\)/);
  assert.equal(none, propertyStylesheet(settings({ rules: [{ name: "a cat", rule: "always" }] })));
});

test("specificity: more characters first, then fewer *, then the list's order", () => {
  const order = (...names: string[]) => bySpecificity(names.map((name) => ({ name, rule: "always" }) as PropertyRuleEntry)).map((e) => e.name);
  assert.deepEqual(order("*", "a*", "*a*", "Wibble *", "Wibble date", "Wibble d*"), ["Wibble date", "Wibble d*", "Wibble *", "a*", "*a*", "*"]);
  assert.deepEqual(order("a*b", "ab*", "ab"), ["ab", "a*b", "ab*"]);
  assert.deepEqual(order("**a**", "a"), ["a", "**a**"]);
});

test("a condition that matches only some of what another matches always wins over it", () => {
  const conditions = ["a", "ab", "aba", "a*", "*a", "a*b", "*a*", "*ab*", "ab*ba", "a*b*a", "*a*b*", "*", "b*", "*b*a"];
  const names: string[] = [""];
  for (let n = 0; n < 6; n++) names.push(...names.filter((x) => x.length === n).flatMap((x) => ["a", "b", "c"].map((c) => x + c)));
  const sets = new Map(conditions.map((c) => [c, new Set(names.filter((k) => matchesCondition(c, k)))]));
  let pairs = 0;
  for (const broad of conditions) {
    for (const narrow of conditions) {
      const b = sets.get(broad)!, n = sets.get(narrow)!;
      if (n.size >= b.size || ![...n].every((k) => b.has(k))) continue;
      pairs++;
      assert.equal(bySpecificity([{ name: broad, rule: "never" }, { name: narrow, rule: "always" }])[0].name, narrow, `${narrow} in ${broad}`);
    }
  }
  assert.ok(pairs > 40, String(pairs));
});

// The rules are edited in place (CCP-56), so a list can hold the same condition twice.
test("a repeated condition is found, and the upper rule decides", () => {
  const above = (...names: string[]) => sameAs(names.map((name) => ({ name, rule: "always" }) as PropertyRuleEntry), names.length - 1);
  assert.equal(above("tags", "status", " Status "), 1);
  assert.equal(above("Wibble *", "wibble **"), 0, "repeated * count as one");
  assert.equal(above("Wibble *", "Wibble date"), null, "an exception is not a repeat");
  assert.equal(above("", " "), null, "a rule being added has nothing to say yet");
  assert.equal(above("status"), null);
  assert.equal(ruleFor("status", settings({ rules: [{ name: "status", rule: "never" }, { name: "Status", rule: "always" }] })), "never");
});

test("rules without a condition are not kept, and conditions lose the space around them", () => {
  assert.deepEqual(completeRules([{ name: "", rule: "always" }, { name: " status ", rule: "never" }, { name: "  ", rule: "never" }]), [{ name: "status", rule: "never" }]);
});
