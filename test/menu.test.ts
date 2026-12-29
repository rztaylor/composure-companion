import test from "node:test";
import assert from "node:assert/strict";
import { effectiveIn, menuStateIn, outcomeMessageIn, tooltipIn, type MenuState } from "../src/core/menu.ts";
import { PRESENTATION, PRESENTATION_BY_DEFAULT, type Plan, type Preset } from "../src/core/presets.ts";

const T = "composure-technical";
const E = "composure-editorial";
const P = "composure-portfolio";

const checkedOf = (s: MenuState<Preset>) => s.entries.filter((e) => e.checked).map((e) => e.choice);

test("labels are the note style names", () => {
  assert.deepEqual(PRESENTATION.label, { everyday: "Everyday", technical: "Technical", editorial: "Editorial", portfolio: "Portfolio" });
  assert.equal(PRESENTATION.name, "Style");
});

test("the style menu lists Everyday, then the three styles with a class", () => {
  const s = menuStateIn(PRESENTATION, undefined, "everyday");
  assert.deepEqual(s.entries.map((e) => [e.choice, e.title]), [
    ["everyday", "Everyday"],
    ["technical", "Technical"],
    ["editorial", "Editorial"],
    ["portfolio", "Portfolio"],
  ]);
});

const checkCases: Array<[string, unknown, Preset[], string[]]> = [
  ["no property: Everyday ticked", undefined, ["everyday"], []],
  ["empty property: Everyday ticked", null, ["everyday"], []],
  ["empty list: Everyday ticked", [], ["everyday"], []],
  ["unrelated classes only: Everyday ticked", ["wide", "composure-wide"], ["everyday"], []],
  ["explicit Technical ticked", ["wide", T], ["technical"], []],
  ["explicit Editorial ticked", [E], ["editorial"], []],
  ["one-class scalar", P, ["portfolio"], []],
  ["conflict: the class in effect ticked, conflict noted", [E, T], ["technical"], ["Several style classes: Technical is in effect"]],
  ["three-way conflict", [T, E, P], ["portfolio"], ["Several style classes: Portfolio is in effect"]],
  ["several classes as one text value: noted", `${T} wide`, ["technical"], ["Obsidian ignores several classes in one text value; choosing writes a list"]],
  ["unsupported type: nothing ticked, noted", 3, [], ["This note's cssclasses can't be changed here"]],
  ["comma text: nothing ticked, noted", "a, b", [], ["This note's cssclasses can't be changed here"]],
];

for (const [name, raw, checked, notes] of checkCases) {
  test(`menu: ${name}`, () => {
    const s = menuStateIn(PRESENTATION, raw, "everyday");
    assert.deepEqual(checkedOf(s), checked);
    assert.deepEqual(s.notes, notes);
  });
}

test("menu entries stay enabled for unsupported values, so choosing explains the refusal", () => {
  assert.ok(menuStateIn(PRESENTATION, { a: 1 }, "everyday").entries.every((e) => !e.disabled));
});

// ---------- what is in effect, and the button's tooltip ----------

test("in effect: the note's own class, or Everyday, which is not a default", () => {
  assert.deepEqual(effectiveIn(PRESENTATION, [T], "everyday"), { choice: "technical", fromDefault: false });
  assert.deepEqual(effectiveIn(PRESENTATION, undefined, "everyday"), { choice: "everyday", fromDefault: false });
  assert.deepEqual(effectiveIn(PRESENTATION, ["wide"], "everyday"), { choice: "everyday", fromDefault: false });
  assert.deepEqual(effectiveIn(PRESENTATION, [E, P], "everyday"), { choice: "portfolio", fromDefault: false });
  assert.equal(effectiveIn(PRESENTATION, 3, "everyday"), null);
});

test("tooltips name the style in effect; Everyday is shown without (default)", () => {
  assert.equal(tooltipIn(PRESENTATION, [T], "everyday"), "Style: Technical");
  assert.equal(tooltipIn(PRESENTATION, undefined, "everyday"), "Style: Everyday");
  assert.equal(tooltipIn(PRESENTATION, [E], "everyday"), "Style: Editorial");
  assert.equal(tooltipIn(PRESENTATION, "a, b", "everyday"), "Style");
});

test("with Technical as the vault's default, a note without a class shows it as the default, and Everyday as its own", () => {
  const fam = PRESENTATION_BY_DEFAULT.technical;
  const D = "composure-everyday";
  assert.equal(tooltipIn(fam, undefined, "technical"), "Style: Technical (default)");
  assert.equal(tooltipIn(fam, [T], "technical"), "Style: Technical");
  assert.equal(tooltipIn(fam, [D], "technical"), "Style: Everyday");
  const ticked = (raw: unknown) => menuStateIn(fam, raw, "technical").entries.filter((e) => e.checked).map((e) => e.choice);
  assert.deepEqual(ticked(undefined), ["technical"]);
  assert.deepEqual(ticked([D]), ["everyday"]);
  assert.equal(outcomeMessageIn(fam, { kind: "write", next: undefined, removed: [E], added: null }, "default", "technical"), "Style: the vault's default (Technical)");
  assert.equal(outcomeMessageIn(fam, { kind: "noop" }, "default", "technical"), "Style already the vault's default (Technical); nothing changed");
});

// ---------- outcome messages ----------

test("messages after a write, a no-op and a refusal", () => {
  const cases: Array<[Plan, Preset, string]> = [
    [{ kind: "write", next: [T], removed: [], added: T }, "technical", "Style: Technical"],
    [{ kind: "write", next: [E], removed: [], added: E }, "editorial", "Style: Editorial"],
    [{ kind: "write", next: undefined, removed: [T], added: null }, "everyday", "Style: Everyday"],
    [{ kind: "write", next: [P], removed: [T], added: null }, "portfolio", "Style: Portfolio"],
    [{ kind: "noop" }, "technical", "Style already Technical; nothing changed"],
    [{ kind: "noop" }, "everyday", "Style already Everyday; nothing changed"],
    [{ kind: "refuse", reason: "Because." }, "technical", "Because."],
  ];
  for (const [plan, choice, expected] of cases) assert.equal(outcomeMessageIn(PRESENTATION, plan, choice, "everyday"), expected);
});
