import test from "node:test";
import assert from "node:assert/strict";
import { defaultTitle, menuState, outcomeMessage, PRESET_LABEL, vaultDefaultFrom, type MenuState } from "../src/core/menu.ts";
import type { Choice, Preset } from "../src/core/presets.ts";

const T = "composure-technical";
const E = "composure-editorial";
const P = "composure-portfolio";

const checkedOf = (s: MenuState) => s.entries.filter((e) => e.checked).map((e) => e.choice);

test("labels are the presentation names", () => {
  assert.deepEqual(PRESET_LABEL, { technical: "Technical", editorial: "Editorial", portfolio: "Portfolio" });
});

test("vault default from the theme's body classes", () => {
  assert.equal(vaultDefaultFrom([], true), "editorial");
  assert.equal(vaultDefaultFrom(["theme-light", "composure-default-editorial"], true), "editorial");
  assert.equal(vaultDefaultFrom(["composure-default-technical"], true), "technical");
  assert.equal(vaultDefaultFrom(["x", "composure-default-portfolio"], true), "portfolio");
  // Theme not active: the default is unknown, whatever classes are left on body.
  assert.equal(vaultDefaultFrom(["composure-default-technical"], false), null);
  assert.equal(vaultDefaultFrom([], false), null);
  // Case matters.
  assert.equal(vaultDefaultFrom(["Composure-Default-Technical"], true), "editorial");
});

test("Use default names the effective default when it is known", () => {
  assert.equal(defaultTitle("editorial"), "Use default (Editorial)");
  assert.equal(defaultTitle("technical"), "Use default (Technical)");
  assert.equal(defaultTitle(null), "Use default");
});

test("menu lists the four choices in order", () => {
  const s = menuState(undefined, "editorial");
  assert.deepEqual(s.entries.map((e) => [e.choice, e.title]), [
    ["default", "Use default (Editorial)"],
    ["technical", "Technical"],
    ["editorial", "Editorial"],
    ["portfolio", "Portfolio"],
  ]);
});

const checkCases: Array<[string, unknown, Choice[], string[]]> = [
  ["no property: Use default ticked", undefined, ["default"], []],
  ["empty property: Use default ticked", null, ["default"], []],
  ["unrelated classes only: Use default ticked", ["wide"], ["default"], []],
  ["explicit Technical ticked", ["wide", T], ["technical"], []],
  ["explicit Editorial ticked, not Use default", [E], ["editorial"], []],
  ["one-class scalar", P, ["portfolio"], []],
  ["conflict: the class in effect ticked, conflict noted", [E, T], ["technical"], ["Several Composure classes: Technical is in effect"]],
  ["three-way conflict", [T, E, P], ["portfolio"], ["Several Composure classes: Portfolio is in effect"]],
  ["several classes as one text value: noted", `${T} wide`, ["technical"], ["Obsidian ignores several classes in one text value; choosing writes a list"]],
  ["unsupported type: nothing ticked, noted", 3, [], ["This note's cssclasses can't be changed here"]],
  ["comma text: nothing ticked, noted", "a, b", [], ["This note's cssclasses can't be changed here"]],
];

for (const [name, raw, checked, notes] of checkCases) {
  test(`menu: ${name}`, () => {
    const s = menuState(raw, "editorial");
    assert.deepEqual(checkedOf(s), checked);
    assert.deepEqual(s.notes, notes);
  });
}

test("menu entries stay enabled for unsupported values, so choosing explains the refusal", () => {
  assert.ok(menuState({ a: 1 }, null).entries.every((e) => !e.disabled));
});

test("menu without the theme says Use default plainly", () => {
  assert.equal(menuState([T], null).entries[0].title, "Use default");
});

// ---------- outcome messages ----------

test("messages after a write, a no-op and a refusal", () => {
  const cases: Array<[Parameters<typeof outcomeMessage>[0], Choice, Preset | null, string]> = [
    [{ kind: "write", next: [T], removed: [], added: T }, "technical", "editorial", "Presentation: Technical"],
    [{ kind: "write", next: undefined, removed: [T], added: null }, "default", "editorial", "Presentation: default (Editorial)"],
    [{ kind: "write", next: ["a"], removed: [T], added: null }, "default", null, "Presentation: default"],
    [{ kind: "write", next: [P], removed: [T], added: null }, "portfolio", "editorial", "Presentation: Portfolio"],
    [{ kind: "noop" }, "technical", "editorial", "Already Technical; nothing changed"],
    [{ kind: "noop" }, "default", "technical", "Already the default (Technical); nothing changed"],
    [{ kind: "noop" }, "default", null, "Already the default; nothing changed"],
    [{ kind: "refuse", reason: "Because." }, "technical", null, "Because."],
  ];
  for (const [plan, choice, def, expected] of cases) assert.equal(outcomeMessage(plan, choice, def), expected);
});
