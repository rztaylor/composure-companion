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
  type PropertySettings,
} from "../src/core/properties.ts";

const settings = (over: Partial<PropertySettings> = {}): PropertySettings => ({ ...DEFAULT_PROPERTY_SETTINGS, ...over });

test("defaults: fold on open, hide empty properties, never show cssclasses", () => {
  assert.equal(DEFAULT_PROPERTY_SETTINGS.foldOnOpen, true);
  assert.equal(DEFAULT_PROPERTY_SETTINGS.defaultRule, "if-not-empty");
  assert.deepEqual(DEFAULT_PROPERTY_SETTINGS.rules, { cssclasses: "never" });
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
  assert.deepEqual(n.rules, { a: "always" });
  // A saved empty rule list stays empty (the person removed the cssclasses rule).
  assert.deepEqual(normalizePropertySettings({ rules: {} }).rules, {});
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
    "input.is-empty",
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

const css = (over: Partial<PropertySettings> = {}) => propertyStylesheet(settings(over));

test("every rule that hides or shows a row is switched off by Show all", () => {
  const out = css({ rules: { a: "never", b: "always" } });
  // Only the layout of the heading line stays, so that the heading does not move when Show all changes.
  for (const block of out.split("}").filter((b) => b.includes("{") && !b.includes("--metadata-display") && !b.includes("flex-basis"))) {
    assert.match(block, /body:not\(\.composure-properties-show-all\)/, block);
  }
});

test("Never shown hides the property, open or folded", () => {
  const out = css({ rules: { secret: "never" } });
  assert.match(out, /\.metadata-property\[data-property-key="secret" i\]\s*\{\s*display: none/);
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
  assert.match(out, /\.metadata-container\.is-collapsed \.metadata-property:not\(\[data-property-key="status" i\]\)/);
  assert.match(out, /\.metadata-container\.is-collapsed \.metadata-add-button/);
  // Obsidian hides every row of a folded block, so the always-shown rows are drawn again.
  assert.match(out, /\.metadata-container\.is-collapsed \.metadata-property\s*\{\s*display: flex/);
  // The theme's count (the block's ::after) stays on the heading line, above the rows: the block becomes a
  // wrapping row through Obsidian's own display variables, so Obsidian can still hide Properties.
  assert.match(out, /\.metadata-container \{\s*--metadata-display-reading: flex;\s*--metadata-display-editing: flex;/);
  assert.match(out, /\.metadata-container > :is\(\.metadata-content, \.metadata-error-container\) \{\s*order: 1;\s*flex-basis: 100%/);
  assert.doesNotMatch(out, /\.metadata-container\s*\{[^}]*display: flex/);
});

test("with nothing always shown, folding stays Obsidian's", () => {
  const out = css({ defaultRule: "if-not-empty", rules: { cssclasses: "never" } });
  assert.doesNotMatch(out, /is-collapsed/);
});

test("default Never shown hides every unlisted property", () => {
  const out = css({ defaultRule: "never", rules: { title: "always" } });
  assert.match(out, /\.metadata-property:not\(\[data-property-key="title" i\]\)\s*\{\s*display: none/);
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
  assert.deepEqual(changedPropertySettings({ ...DEFAULT_PROPERTY_SETTINGS, rules: { CSSClasses: "never" } }), []);
  assert.deepEqual(changedPropertySettings({ foldOnOpen: true, defaultRule: "always", rules: { status: "always" } }), ["defaultRule", "rules"]);
});
