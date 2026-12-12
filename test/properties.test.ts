import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PROPERTY_SETTINGS,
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
    ".multi-select-container:not(:has(.multi-select-pill))",
    'input[type="number"]:placeholder-shown',
    'input[data-indeterminate="true"]',
    "input.is-empty",
  ]) {
    assert.ok(EMPTY_VALUE.includes(part), part);
  }
});

const css = (over: Partial<PropertySettings> = {}) => propertyStylesheet(settings(over));

test("every rule is switched off by Show all", () => {
  const out = css({ rules: { a: "never", b: "always" } });
  for (const block of out.split("}").filter((b) => b.includes("{"))) {
    assert.match(block, /body:not\(\.composure-properties-show-all\)/, block);
  }
});

test("Never shown hides the property, open or folded", () => {
  const out = css({ rules: { secret: "never" } });
  assert.match(out, /\.metadata-property\[data-property-key="secret" i\]\s*\{\s*display: none/);
});

test("Shown if not empty hides empty values, but never while the row is being edited", () => {
  const out = css({ defaultRule: "if-not-empty", rules: {} });
  assert.match(out, /\.metadata-property:not\(:focus-within\):has\(> \.metadata-property-value :is\(/);
  // Listed properties with another rule are excluded from the default.
  const listed = css({ defaultRule: "if-not-empty", rules: { keep: "always" } });
  assert.match(listed, /:not\(\[data-property-key="keep" i\]\)/);
});

test("Always shown properties stay visible on the folded line; the others and Add property are hidden there", () => {
  const out = css({ rules: { status: "always" } });
  assert.match(out, /\.metadata-container\.is-collapsed > \.metadata-content\s*\{\s*display: block !important/);
  assert.match(out, /\.metadata-container\.is-collapsed \.metadata-property:not\(\[data-property-key="status" i\]\)/);
  assert.match(out, /\.metadata-container\.is-collapsed \.metadata-add-button/);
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
