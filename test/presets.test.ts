import test from "node:test";
import assert from "node:assert/strict";
import {
  OWNED_CLASSES, PRESETS, PRESET_CLASS, applyPlan, describe, isOwned, parseCssClasses, planChange,
  type Choice, type Plan, type Preset,
} from "../src/core/presets.ts";

const T = "composure-technical";
const E = "composure-editorial";
const P = "composure-portfolio";

test("four note styles; the plugin owns exactly the three style classes, and Everyday has none", () => {
  assert.deepEqual([...PRESETS], ["everyday", "technical", "editorial", "portfolio"]);
  assert.deepEqual([...OWNED_CLASSES].sort(), [E, P, T]);
  assert.equal(PRESET_CLASS.technical, T);
  assert.equal(PRESET_CLASS.everyday, null);
  // The removed Default note style's classes, and a would-be Everyday class, are not the plugin's.
  assert.equal(isOwned("composure-everyday"), false);
  for (const c of [T, E, P]) assert.equal(isOwned(c), true, c);
  // Class names are case-sensitive, as in CSS: these are unrelated classes.
  for (const c of ["Composure-Technical", "COMPOSURE-PORTFOLIO", "composure-technical ", "composure-default-technical", "composure", ""]) {
    assert.equal(isOwned(c), false, JSON.stringify(c));
  }
});

// ---------- parseCssClasses ----------

const parseCases: Array<[string, unknown, ReturnType<typeof parseCssClasses>]> = [
  ["property absent", undefined, { ok: true, classes: [], form: "missing" }],
  ["empty value (cssclasses:)", null, { ok: true, classes: [], form: "empty" }],
  ["empty string", "", { ok: true, classes: [], form: "empty" }],
  ["whitespace-only string", "  \t ", { ok: true, classes: [], form: "empty" }],
  ["empty list", [], { ok: true, classes: [], form: "empty" }],
  ["list", [T, "wide"], { ok: true, classes: [T, "wide"], form: "list" }],
  ["list keeps duplicates and order", ["b", T, "b"], { ok: true, classes: ["b", T, "b"], form: "list" }],
  ["list keeps case", ["Composure-Technical"], { ok: true, classes: ["Composure-Technical"], form: "list" }],
  ["list item with a space is kept verbatim", ["a b", T], { ok: true, classes: ["a b", T], form: "list" }],
  ["scalar, one class", T, { ok: true, classes: [T], form: "scalar" }],
  ["scalar, padded", `  ${T}  `, { ok: true, classes: [T], form: "scalar" }],
  ["scalar, space separated", `${T} wide`, { ok: true, classes: [T, "wide"], form: "scalar" }],
  ["scalar, tabs and newlines", `wide\t${T}\n  extra`, { ok: true, classes: ["wide", T, "extra"], form: "scalar" }],
];

for (const [name, raw, expected] of parseCases) {
  test(`parse: ${name}`, () => assert.deepEqual(parseCssClasses(raw), expected));
}

const unsupported: Array<[string, unknown]> = [
  ["a number", 3],
  ["zero", 0],
  ["a boolean", true],
  ["false", false],
  ["a map", { a: 1 }],
  ["a list with a number", [T, 3]],
  ["a list with an empty item (null)", [T, null]],
  ["a list with a nested list", [[T]]],
  ["a list with a map", [{ a: T }]],
  ["a scalar with a comma", `${T}, wide`],
  ["a scalar with a comma and no space", `${T},wide`],
];

for (const [name, raw] of unsupported) {
  test(`parse refuses ${name}`, () => {
    const r = parseCssClasses(raw);
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.reason, /\S/);
  });
}

test("parse does not mutate the value it reads", () => {
  const list = [T, "a"];
  parseCssClasses(list);
  assert.deepEqual(list, [T, "a"]);
});

// ---------- describe ----------

const describeCases: Array<[string, string[], Preset | undefined, ReturnType<typeof describe>]> = [
  ["nothing: Everyday", [], undefined, { explicit: null, effective: "everyday", conflict: false, owned: [] }],
  ["unrelated only: Everyday", ["wide"], undefined, { explicit: null, effective: "everyday", conflict: false, owned: [] }],
  ["nothing under a Technical vault default", [], "technical", { explicit: null, effective: "technical", conflict: false, owned: [] }],
  ["explicit Editorial beats a Technical default", [E], "technical", { explicit: "editorial", effective: "editorial", conflict: false, owned: [E] }],
  ["Technical", ["a", T], undefined, { explicit: "technical", effective: "technical", conflict: false, owned: [T] }],
  ["same class twice is not a conflict", [T, T], undefined, { explicit: "technical", effective: "technical", conflict: false, owned: [T] }],
  ["wrong case is not owned", ["Composure-Portfolio", E], undefined, { explicit: "editorial", effective: "editorial", conflict: false, owned: [E] }],
  ["Technical and Editorial: Technical wins", [E, T], undefined, { explicit: "technical", effective: "technical", conflict: true, owned: [E, T] }],
  ["Editorial and Portfolio: Portfolio wins", [P, E], undefined, { explicit: "portfolio", effective: "portfolio", conflict: true, owned: [P, E] }],
  ["all three: Portfolio wins", [T, E, P], undefined, { explicit: "portfolio", effective: "portfolio", conflict: true, owned: [T, E, P] }],
  ["Technical and Portfolio, order irrelevant", [P, T], "editorial", { explicit: "portfolio", effective: "portfolio", conflict: true, owned: [P, T] }],
];

for (const [name, classes, vaultDefault, expected] of describeCases) {
  test(`describe: ${name}`, () => assert.deepEqual(describe(classes, vaultDefault), expected));
}

// ---------- planChange ----------

const write = (next: string[] | undefined, removed: string[], added: string | null): Plan => ({ kind: "write", next, removed, added });
const NOOP: Plan = { kind: "noop" };

const planCases: Array<[string, unknown, Choice, Plan]> = [
  // Choosing Everyday removes the style class, exactly as "default" does
  ["Everyday on missing", undefined, "everyday", NOOP],
  ["Everyday on empty list", [], "everyday", NOOP],
  ["Everyday on unrelated only", ["a", "composure-wide"], "everyday", NOOP],
  ["Everyday removes the last class: property removed", [T], "everyday", write(undefined, [T], null)],
  ["Everyday keeps unrelated and other families in order", ["a", E, "composure-wide"], "everyday", write(["a", "composure-wide"], [E], null)],
  ["Everyday clears a conflict", [P, "a", T], "everyday", write(["a"], [P, T], null)],
  ["Everyday on a scalar with several classes", `a ${P}`, "everyday", write(["a"], [P], null)],
  // Choosing a presentation
  ["missing + Technical", undefined, "technical", write([T], [], T)],
  ["empty + Technical", null, "technical", write([T], [], T)],
  ["empty list + Portfolio", [], "portfolio", write([P], [], P)],
  ["empty string + Editorial", "", "editorial", write([E], [], E)],
  ["unrelated classes: appended at the end", ["a", "b"], "technical", write(["a", "b", T], [], T)],
  ["replace keeps the owned position", ["a", E, "b"], "technical", write(["a", T, "b"], [E], T)],
  ["replace at the start", [E, "a", "b"], "portfolio", write([P, "a", "b"], [E], P)],
  ["replace at the end", ["a", "b", P], "editorial", write(["a", "b", E], [P], E)],
  ["unrelated duplicates and case survive", ["x", "Composure-Technical", E, "x"], "technical", write(["x", "Composure-Technical", T, "x"], [E], T)],
  ["explicit Editorial is written, not treated as default", ["a"], "editorial", write(["a", E], [], E)],
  // Re-selecting
  ["reselect sole list class", ["a", T], "technical", NOOP],
  ["reselect sole class in a one-token scalar", T, "technical", NOOP],
  ["reselect Editorial", [E], "editorial", NOOP],
  // Conflicts and duplicates
  ["conflict repaired to the chosen class at the first owned position", ["a", E, "b", P], "technical", write(["a", T, "b"], [E, P], T)],
  ["conflict: choose one that is present keeps it once", [E, "a", T], "technical", write([T, "a"], [E], null)],
  ["conflict: choose the one in effect", [T, P], "portfolio", write([P], [T], null)],
  ["duplicate of the chosen class collapses to one", [T, "a", T], "technical", write([T, "a"], [], null)],
  ["duplicate of another class replaced", [E, E], "technical", write([T], [E], T)],
  // Legacy scalar
  ["scalar with several classes becomes a list", `wide ${E}`, "technical", write(["wide", T], [E], T)],
  ["scalar reselect with several classes is written as a list (Obsidian ignores that scalar)", `${T} wide`, "technical", write([T, "wide"], [], null)],
  ["one-token unrelated scalar + preset", "wide", "portfolio", write(["wide", P], [], P)],
  // Use default
  ["default on missing", undefined, "default", NOOP],
  ["default on empty value", null, "default", NOOP],
  ["default on empty list", [], "default", NOOP],
  ["default on empty string", "", "default", NOOP],
  ["default on unrelated only", ["a", "b"], "default", NOOP],
  ["default on unrelated scalar with one class", "wide", "default", NOOP],
  ["default removes the last class: property removed", [T], "default", write(undefined, [T], null)],
  ["default removes the only scalar class", T, "default", write(undefined, [T], null)],
  ["default keeps unrelated in order", ["a", T, "b"], "default", write(["a", "b"], [T], null)],
  ["default clears a conflict", [P, "a", E], "default", write(["a"], [P, E], null)],
  ["default removes duplicates of owned classes", [T, T], "default", write(undefined, [T], null)],
  ["default on scalar with several classes", `a ${P} b`, "default", write(["a", "b"], [P], null)],
  ["default on unrelated multi-token scalar is a no-op (nothing owned)", "a b", "default", NOOP],
];

for (const [name, raw, choice, expected] of planCases) {
  test(`plan: ${name}`, () => assert.deepEqual(planChange(raw, choice), expected));
}

for (const [name, raw] of unsupported) {
  for (const choice of ["default", "technical"] as Choice[]) {
    test(`plan refuses ${name} (${choice})`, () => {
      const plan = planChange(raw, choice);
      assert.equal(plan.kind, "refuse");
      if (plan.kind === "refuse") assert.match(plan.reason, /cssclasses/);
    });
  }
}

test("every write leaves exactly one owned class (or none for Everyday and default)", () => {
  const inputs: unknown[] = [undefined, null, [], "", "a", [T], [E, P], ["a", T, "b", E, P], `${P} ${T}`, [T, T, "x"]];
  for (const raw of inputs) {
    for (const choice of ["default", ...PRESETS] as Choice[]) {
      const plan = planChange(raw, choice);
      const before = parseCssClasses(raw);
      assert.ok(before.ok);
      const after = plan.kind === "write" ? (plan.next ?? []) : before.classes;
      const owned = after.filter(isOwned);
      const cls = choice === "default" ? null : PRESET_CLASS[choice];
      assert.deepEqual(owned, cls === null ? [] : [cls], `${JSON.stringify(raw)} ${choice}`);
      // Unrelated classes keep their order.
      assert.deepEqual(after.filter((c) => !isOwned(c)), before.classes.filter((c) => !isOwned(c)));
      // Applying the same choice again changes nothing.
      if (plan.kind === "write") assert.deepEqual(planChange(plan.next, choice), NOOP, `${JSON.stringify(raw)} ${choice} twice`);
    }
  }
});

test("plan does not mutate the value it reads", () => {
  const list = ["a", E, "b"];
  planChange(list, "technical");
  assert.deepEqual(list, ["a", E, "b"]);
});

// ---------- applyPlan ----------

test("applyPlan sets cssclasses and leaves every other property, and their order, alone", () => {
  const fm: Record<string, unknown> = { title: "Runbook", cssclasses: ["a", E], cssclass: "legacy-thing", tags: ["x"], n: 3 };
  applyPlan(fm, write(["a", T], [E], T));
  assert.deepEqual(fm, { title: "Runbook", cssclasses: ["a", T], cssclass: "legacy-thing", tags: ["x"], n: 3 });
  assert.deepEqual(Object.keys(fm), ["title", "cssclasses", "cssclass", "tags", "n"]);
});

test("applyPlan adds cssclasses at the end when the property was missing", () => {
  const fm: Record<string, unknown> = { title: "x" };
  applyPlan(fm, write([P], [], P));
  assert.deepEqual(Object.keys(fm), ["title", "cssclasses"]);
  assert.deepEqual(fm.cssclasses, [P]);
});

test("applyPlan deletes cssclasses for an empty result and keeps the legacy cssclass property", () => {
  const fm: Record<string, unknown> = { a: 1, cssclasses: [T], cssclass: T };
  applyPlan(fm, write(undefined, [T], null));
  assert.deepEqual(fm, { a: 1, cssclass: T });
});

test("applyPlan does nothing for noop and refuse", () => {
  for (const plan of [NOOP, { kind: "refuse", reason: "cssclasses is a number" } as Plan]) {
    const fm: Record<string, unknown> = { cssclasses: 3, other: "y" };
    applyPlan(fm, plan);
    assert.deepEqual(fm, { cssclasses: 3, other: "y" });
  }
});

test("applyPlan writes a fresh array, not the plan's own", () => {
  const plan = write(["a", T], [], T);
  const fm: Record<string, unknown> = {};
  applyPlan(fm, plan);
  (fm.cssclasses as string[]).push("z");
  assert.deepEqual(plan.kind === "write" && plan.next, ["a", T]);
});

test("plan + apply on a frontmatter object, end to end, for every choice", () => {
  for (const choice of ["default", ...PRESETS] as Choice[]) {
    const fm: Record<string, unknown> = { title: "t", cssclasses: `wide ${E}`, cssclass: "old", date: "2026-01-01" };
    applyPlan(fm, planChange(fm.cssclasses, choice));
    assert.deepEqual(Object.keys(fm).filter((k) => k !== "cssclasses"), ["title", "cssclass", "date"]);
    assert.equal(fm.cssclass, "old");
    const cls = choice === "default" ? null : PRESET_CLASS[choice];
    assert.deepEqual(fm.cssclasses, cls === null ? ["wide"] : ["wide", cls]);
  }
});
