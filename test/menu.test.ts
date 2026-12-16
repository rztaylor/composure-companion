import test from "node:test";
import assert from "node:assert/strict";
import { effectiveIn, menuState, outcomeMessage, PRESET_LABEL, tooltipIn, vaultDefaultFrom, type MenuState } from "../src/core/menu.ts";
import { PRESENTATION, type Choice, type Preset } from "../src/core/presets.ts";

const T = "composure-technical";
const E = "composure-editorial";
const P = "composure-portfolio";

const checkedOf = (s: MenuState) => s.entries.filter((e) => e.checked).map((e) => e.choice);

test("labels are the note style names", () => {
  assert.deepEqual(PRESET_LABEL, { technical: "Technical", editorial: "Editorial", portfolio: "Portfolio" });
  assert.equal(PRESENTATION.name, "Style");
});

test("vault default from the theme's body classes", () => {
  assert.equal(vaultDefaultFrom([], true), "editorial");
  assert.equal(vaultDefaultFrom(["theme-light", "composure-default-editorial"], true), "editorial");
  assert.equal(vaultDefaultFrom(["composure-default-technical"], true), "technical");
  assert.equal(vaultDefaultFrom(["x", "composure-default-portfolio"], true), "portfolio");
  // Theme not active: Editorial, whatever classes are left on body.
  assert.equal(vaultDefaultFrom(["composure-default-technical"], false), "editorial");
  assert.equal(vaultDefaultFrom([], false), "editorial");
  // Case matters.
  assert.equal(vaultDefaultFrom(["Composure-Default-Technical"], true), "editorial");
});

test("the style menu lists the three styles, with no Use default", () => {
  const s = menuState(undefined, "editorial");
  assert.deepEqual(s.entries.map((e) => [e.choice, e.title]), [
    ["technical", "Technical"],
    ["editorial", "Editorial"],
    ["portfolio", "Portfolio"],
  ]);
});

const checkCases: Array<[string, unknown, Preset, Preset[], string[]]> = [
  ["no property: the vault default ticked", undefined, "editorial", ["editorial"], []],
  ["no property, Technical vault default", undefined, "technical", ["technical"], []],
  ["no property, Portfolio vault default", undefined, "portfolio", ["portfolio"], []],
  ["empty property: the vault default ticked", null, "editorial", ["editorial"], []],
  ["unrelated classes only: the vault default ticked", ["wide"], "technical", ["technical"], []],
  ["explicit Technical ticked over the vault default", ["wide", T], "editorial", ["technical"], []],
  ["explicit Editorial ticked when the default is Portfolio", [E], "portfolio", ["editorial"], []],
  ["one-class scalar", P, "editorial", ["portfolio"], []],
  ["conflict: the class in effect ticked, conflict noted", [E, T], "editorial", ["technical"], ["Several style classes: Technical is in effect"]],
  ["three-way conflict", [T, E, P], "editorial", ["portfolio"], ["Several style classes: Portfolio is in effect"]],
  ["several classes as one text value: noted", `${T} wide`, "editorial", ["technical"], ["Obsidian ignores several classes in one text value; choosing writes a list"]],
  ["unsupported type: nothing ticked, noted", 3, "editorial", [], ["This note's cssclasses can't be changed here"]],
  ["comma text: nothing ticked, noted", "a, b", "editorial", [], ["This note's cssclasses can't be changed here"]],
];

for (const [name, raw, def, checked, notes] of checkCases) {
  test(`menu: ${name}`, () => {
    const s = menuState(raw, def);
    assert.deepEqual(checkedOf(s), checked);
    assert.deepEqual(s.notes, notes);
  });
}

test("menu entries stay enabled for unsupported values, so choosing explains the refusal", () => {
  assert.ok(menuState({ a: 1 }, "editorial").entries.every((e) => !e.disabled));
});

// ---------- what is in effect, and the button's tooltip ----------

test("in effect: the note's own class, or the vault default", () => {
  assert.deepEqual(effectiveIn(PRESENTATION, [T], "editorial"), { choice: "technical", fromDefault: false });
  assert.deepEqual(effectiveIn(PRESENTATION, undefined, "portfolio"), { choice: "portfolio", fromDefault: true });
  assert.deepEqual(effectiveIn(PRESENTATION, [E, P], "technical"), { choice: "portfolio", fromDefault: false });
  // The explicit class equal to the default is still the note's own.
  assert.deepEqual(effectiveIn(PRESENTATION, [E], "editorial"), { choice: "editorial", fromDefault: false });
  assert.equal(effectiveIn(PRESENTATION, 3, "editorial"), null);
});

test("tooltips name what is in effect and mark the default", () => {
  assert.equal(tooltipIn(PRESENTATION, [T], "editorial"), "Style: Technical");
  assert.equal(tooltipIn(PRESENTATION, undefined, "editorial"), "Style: Editorial (default)");
  assert.equal(tooltipIn(PRESENTATION, [E], "editorial"), "Style: Editorial");
  assert.equal(tooltipIn(PRESENTATION, "a, b", "editorial"), "Style");
});

// ---------- outcome messages ----------

test("messages after a write, a no-op and a refusal", () => {
  const cases: Array<[Parameters<typeof outcomeMessage>[0], Choice, Preset, string]> = [
    [{ kind: "write", next: [T], removed: [], added: T }, "technical", "editorial", "Style: Technical"],
    [{ kind: "write", next: [E], removed: [], added: E }, "editorial", "editorial", "Style: Editorial"],
    [{ kind: "write", next: undefined, removed: [T], added: null }, "default", "editorial", "Style: default (Editorial)"],
    [{ kind: "write", next: [P], removed: [T], added: null }, "portfolio", "editorial", "Style: Portfolio"],
    [{ kind: "noop" }, "technical", "editorial", "Already Technical; nothing changed"],
    [{ kind: "noop" }, "default", "technical", "Already the default (Technical); nothing changed"],
    [{ kind: "refuse", reason: "Because." }, "technical", "editorial", "Because."],
  ];
  for (const [plan, choice, def, expected] of cases) assert.equal(outcomeMessage(plan, choice, def), expected);
});
