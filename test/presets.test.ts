import test from "node:test";
import assert from "node:assert/strict";
import {
  PRESENTATION, PRESENTATION_BY_DEFAULT, PRESETS, PRESET_CLASS, PROPERTIES, WIDTH, applyPlan, describeIn, parseCssClasses,
  planChangeIn, type Description, type Family, type Plan, type Preset,
} from "../src/core/presets.ts";

const D = "composure-everyday";
const T = "composure-technical";
const E = "composure-editorial";
const P = "composure-portfolio";

test("four note styles; the plugin owns exactly their four classes", () => {
  assert.deepEqual([...PRESETS], ["everyday", "technical", "editorial", "portfolio"]);
  assert.deepEqual([...PRESENTATION.owned].sort(), [E, D, P, T].sort());
  assert.equal(PRESET_CLASS.technical, T);
  assert.equal(PRESET_CLASS.everyday, D);
  // The default note style's classes go on body, never on a note.
  for (const c of [D, T, E, P]) assert.equal(PRESENTATION.owned.has(c), true, c);
  // Class names are case-sensitive, as in CSS: these are unrelated classes.
  for (const c of ["Composure-Technical", "COMPOSURE-PORTFOLIO", "composure-technical ", "composure-default-technical", "composure", ""]) {
    assert.equal(PRESENTATION.owned.has(c), false, JSON.stringify(c));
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

// ---------- describeIn, for the note style ----------

const describeCases: Array<[string, string[], Preset | undefined, Description<Preset>]> = [
  ["nothing: Everyday", [], undefined, { explicit: null, effective: "everyday", conflict: false, owned: [] }],
  ["unrelated only: Everyday", ["wide"], undefined, { explicit: null, effective: "everyday", conflict: false, owned: [] }],
  ["nothing, following a Technical fallback", [], "technical", { explicit: null, effective: "technical", conflict: false, owned: [] }],
  ["explicit Editorial beats a Technical fallback", [E], "technical", { explicit: "editorial", effective: "editorial", conflict: false, owned: [E] }],
  ["Technical", ["a", T], undefined, { explicit: "technical", effective: "technical", conflict: false, owned: [T] }],
  ["same class twice is not a conflict", [T, T], undefined, { explicit: "technical", effective: "technical", conflict: false, owned: [T] }],
  ["wrong case is not owned", ["Composure-Portfolio", E], undefined, { explicit: "editorial", effective: "editorial", conflict: false, owned: [E] }],
  ["Technical and Editorial: Technical wins", [E, T], undefined, { explicit: "technical", effective: "technical", conflict: true, owned: [E, T] }],
  ["Editorial and Portfolio: Portfolio wins", [P, E], undefined, { explicit: "portfolio", effective: "portfolio", conflict: true, owned: [P, E] }],
  ["all three: Portfolio wins", [T, E, P], undefined, { explicit: "portfolio", effective: "portfolio", conflict: true, owned: [T, E, P] }],
  ["Technical and Portfolio, order irrelevant", [P, T], "editorial", { explicit: "portfolio", effective: "portfolio", conflict: true, owned: [P, T] }],
];

for (const [name, classes, fallback, expected] of describeCases) {
  test(`describe: ${name}`, () => assert.deepEqual(describeIn(PRESENTATION, classes, fallback), expected));
}

// ---------- planChangeIn, for the note style ----------

const write = (next: string[] | undefined, removed: string[], added: string | null): Plan => ({ kind: "write", next, removed, added });
const NOOP: Plan = { kind: "noop" };

const planCases: Array<[string, unknown, Preset, Plan]> = [
  // Choosing Everyday removes the style class; with none to remove it writes nothing
  ["Everyday on missing", undefined, "everyday", NOOP],
  ["Everyday on empty value", null, "everyday", NOOP],
  ["Everyday on empty list", [], "everyday", NOOP],
  ["Everyday on empty string", "", "everyday", NOOP],
  ["Everyday on unrelated only", ["a", "composure-wide"], "everyday", NOOP],
  ["Everyday on an unrelated one-class scalar", "wide", "everyday", NOOP],
  ["Everyday on an unrelated multi-token scalar is a no-op (nothing owned)", "a b", "everyday", NOOP],
  ["Everyday removes the last class: property removed", [T], "everyday", write(undefined, [T], null)],
  ["Everyday removes the only scalar class", T, "everyday", write(undefined, [T], null)],
  ["Everyday removes duplicates of owned classes", [T, T], "everyday", write(undefined, [T], null)],
  ["Everyday keeps unrelated and other families in order", ["a", E, "composure-wide"], "everyday", write(["a", "composure-wide"], [E], null)],
  ["Everyday clears a conflict", [P, "a", T], "everyday", write(["a"], [P, T], null)],
  ["Everyday on a scalar with several classes", `a ${P} b`, "everyday", write(["a", "b"], [P], null)],
  ["Everyday leaves a note that names it alone", ["a", D], "everyday", NOOP],
  ["Everyday beside another style's class: both go", [D, "a", T], "everyday", write(["a"], [D, T], null)],
  ["another style replaces Everyday's class", ["a", D], "technical", write(["a", T], [D], T)],
  // Choosing a note style with a class
  ["missing + Technical", undefined, "technical", write([T], [], T)],
  ["empty + Technical", null, "technical", write([T], [], T)],
  ["empty list + Portfolio", [], "portfolio", write([P], [], P)],
  ["empty string + Editorial", "", "editorial", write([E], [], E)],
  ["unrelated classes: appended at the end", ["a", "b"], "technical", write(["a", "b", T], [], T)],
  ["replace keeps the owned position", ["a", E, "b"], "technical", write(["a", T, "b"], [E], T)],
  ["replace at the start", [E, "a", "b"], "portfolio", write([P, "a", "b"], [E], P)],
  ["replace at the end", ["a", "b", P], "editorial", write(["a", "b", E], [P], E)],
  ["unrelated duplicates and case survive", ["x", "Composure-Technical", E, "x"], "technical", write(["x", "Composure-Technical", T, "x"], [E], T)],
  ["explicit Editorial is written", ["a"], "editorial", write(["a", E], [], E)],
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
];

for (const [name, raw, choice, expected] of planCases) {
  test(`plan: ${name}`, () => assert.deepEqual(planChangeIn(PRESENTATION, raw, choice), expected));
}

// ---------- a vault whose default note style is not Everyday (Composure COM-126) ----------

test("under another default, Everyday is written as its class, and only the default command removes one", () => {
  const fam = PRESENTATION_BY_DEFAULT.technical;
  const cases: Array<[unknown, Preset | "default", Plan]> = [
    [undefined, "everyday", write([D], [], D)],
    [["a", T], "everyday", write(["a", D], [T], D)],
    [[D], "everyday", NOOP],
    // The default's own style is written too, so the note keeps it if the default changes.
    [undefined, "technical", write([T], [], T)],
    [[D, "a"], "default", write(["a"], [D], null)],
    [[E], "default", write(undefined, [E], null)],
    [["a"], "default", NOOP],
  ];
  for (const [raw, choice, expected] of cases) assert.deepEqual(planChangeIn(fam, raw, choice), expected, `${JSON.stringify(raw)} ${choice}`);
});

test("each default describes a note without a class as itself, and Everyday's class gives way to the others", () => {
  for (const p of PRESETS) {
    const fam = PRESENTATION_BY_DEFAULT[p];
    assert.equal(describeIn(fam, ["a"]).effective, p);
    assert.deepEqual(describeIn(fam, [D]), { explicit: "everyday", effective: "everyday", conflict: false, owned: [D] });
    assert.deepEqual(describeIn(fam, [D, E]), { explicit: "editorial", effective: "editorial", conflict: true, owned: [D, E] });
  }
});

for (const [name, raw] of unsupported) {
  for (const choice of ["everyday", "technical"] as Preset[]) {
    test(`plan refuses ${name} (${choice})`, () => {
      const plan = planChangeIn(PRESENTATION, raw, choice);
      assert.equal(plan.kind, "refuse");
      if (plan.kind === "refuse") assert.match(plan.reason, /cssclasses/);
    });
  }
}

// ---------- every family: note style, width, Properties layout ----------

const FAMILIES: ReadonlyArray<Family<string>> = [PRESENTATION, PRESENTATION_BY_DEFAULT.technical, WIDTH, PROPERTIES];
const classesOf = (fam: Family<string>) => fam.keys.map((k) => fam.classOf[k]).filter((c): c is string => c !== null);

test("each family owns exactly its classed choices, and no class belongs to two families", () => {
  const seen = new Set<string>();
  for (const fam of FAMILIES.filter((f) => f !== PRESENTATION_BY_DEFAULT.technical)) {
    assert.deepEqual([...fam.owned].sort(), classesOf(fam).sort(), fam.name);
    // The priority lists every classed choice once; a choice with no class can't be "in effect" by its class.
    assert.deepEqual([...fam.priority].sort(), fam.keys.filter((k) => fam.classOf[k] !== null).sort(), fam.name);
    // A bare choice is what a note without the family's class shows; a choice without a class is always bare.
    if (fam.bare !== null) assert.equal(fam.themeDefault, fam.bare, fam.name);
    for (const k of fam.keys) if (fam.classOf[k] === null) assert.equal(k, fam.bare, fam.name);
    for (const c of fam.owned) {
      assert.ok(!seen.has(c), c);
      seen.add(c);
    }
  }
});

test("every choice in every family leaves exactly its own class (none for the bare choice), and nothing else changes", () => {
  const st = [T, E, P];
  const [wd, pr] = [WIDTH, PROPERTIES].map(classesOf);
  const inputs: unknown[] = [
    undefined, null, [], "", "a", `${st[0]} ${wd[0]}`, [st[1], st[2]], [wd[0], wd[1], pr[0], pr[1]],
    ["a", st[0], "b", wd[2], pr[1], st[1], "a"], [pr[0], pr[0], "x"], ["Composure-Technical", st[2]],
  ];
  for (const fam of FAMILIES) {
    for (const choice of [...fam.keys, "default"]) {
      for (const raw of inputs) {
        const at = `${fam.name} ${choice} ${JSON.stringify(raw)}`;
        const plan = planChangeIn(fam, raw, choice);
        const before = parseCssClasses(raw);
        assert.ok(before.ok);
        const after = plan.kind === "write" ? (plan.next ?? []) : before.classes;
        const cls = choice === "default" || choice === fam.bare ? null : fam.classOf[choice];
        assert.deepEqual(after.filter((c) => fam.owned.has(c)), cls === null ? [] : [cls], at);
        // Every other class, the other families' included, keeps its order, case and duplicates.
        const others = (list: readonly string[]) => list.filter((c) => !fam.owned.has(c));
        assert.deepEqual(others(after), others(before.classes), at);
        // Applying the same choice again changes nothing.
        if (plan.kind === "write") assert.deepEqual(planChangeIn(fam, plan.next, choice), NOOP, `${at} twice`);
      }
    }
  }
});

test("plan does not mutate the value it reads", () => {
  const list = ["a", E, "b"];
  planChangeIn(PRESENTATION, list, "technical");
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
  for (const choice of PRESETS) {
    const fm: Record<string, unknown> = { title: "t", cssclasses: `wide ${E}`, cssclass: "old", date: "2026-01-01" };
    applyPlan(fm, planChangeIn(PRESENTATION, fm.cssclasses, choice));
    assert.deepEqual(Object.keys(fm).filter((k) => k !== "cssclasses"), ["title", "cssclass", "date"]);
    assert.equal(fm.cssclass, "old");
    assert.deepEqual(fm.cssclasses, choice === "everyday" ? ["wide"] : ["wide", PRESET_CLASS[choice]]);
  }
});
