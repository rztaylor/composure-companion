import test from "node:test";
import assert from "node:assert/strict";
import {
  applyRepair, checkClasses, checkHint, editDistance, hasFrontmatter, intendedClass, NOTE_CLASSES, planRepair, repairMessage, type Finding,
} from "../src/core/check.ts";
import { contractNames } from "../src/core/themeSettings.ts";

const T = "composure-technical", E = "composure-editorial", P = "composure-portfolio", W = "composure-wide";
type FM = Record<string, unknown>;

const found = (fm: FM | undefined): Finding[] => {
  const c = checkClasses(fm);
  assert.ok(c.ok);
  return c.findings;
};
/** Apply every fix (or those `pick` keeps) and return the frontmatter afterwards. */
const fixed = (fm: FM, pick: (f: Finding) => boolean = () => true): FM => {
  const out = structuredClone(fm);
  applyRepair(out, planRepair(fm, new Set(found(fm).filter(pick).map((f) => f.id))));
  return out;
};

test("edit distance counts insertions, deletions, replacements and swaps", () => {
  for (const [a, b, n] of [["", "", 0], ["", "abc", 3], ["wide", "wider", 1], ["centre", "center", 1], ["wide", "mine", 2], ["ab", "ab", 0]] as const) {
    assert.equal(editDistance(a, b), n, `${a} ${b}`);
    assert.equal(editDistance(b, a), n, `${b} ${a}`);
  }
});

test("every Composure class is known as written, and found in the wrong case, with underscores or with one slip", () => {
  assert.equal(NOTE_CLASSES.length, 16);
  for (const cls of NOTE_CLASSES) {
    assert.equal(intendedClass(cls), null, cls);
    assert.equal(intendedClass(cls.toUpperCase()), cls);
    assert.equal(intendedClass(` ${cls} `), cls);
    assert.equal(intendedClass(cls.replace(/-/g, "_")), cls);
    assert.equal(intendedClass(cls.replace("composure", "compsure")), cls);
    assert.equal(intendedClass(`${cls}x`), cls);
  }
});

test("near-miss names people write", () => {
  const cases: Array<[string, string]> = [
    ["Composure-Technical", T], ["composure-wider", W], ["composure-tables-striped", "composure-table-striped"],
    ["composure-table-stripes", "composure-table-striped"], ["composure-table-centre", "composure-table-center"],
    ["composure-table-no-wrap", "composure-table-nowrap"], ["composure-full-width", "composure-full"], ["composure-seamless", "composure-embed-seamless"],
    ["composure-embeds-seamless", "composure-embed-seamless"], ["composure-editoral", E], ["composure-portfollio", P], ["composure-techncial", T],
  ];
  for (const [written, cls] of cases) assert.equal(intendedClass(written), cls, written);
});

test("unrelated classes are never taken for a Composure class", () => {
  const theirs = ["composure", "composure-", "composure-mine", "composure-table-tall", "composure-everyday", "composure-notes", "wide", "technical", "", "my-class", "constructor", "cards"];
  for (const c of theirs) assert.equal(intendedClass(c), null, JSON.stringify(c));
  // The theme's vault-wide classes, which belong on body, are not misspelt note classes.
  for (const c of contractNames().classes) assert.equal(intendedClass(c), null, c);
  assert.deepEqual(found({ cssclasses: theirs, cssclass: "composure-mine cards" }), []);
});

test("clean notes have nothing to fix, and no hint", () => {
  for (const fm of [undefined, {}, { cssclasses: null }, { cssclasses: [T, W, "x"] }, { cssclasses: T }, { cssclasses: "a b" }, { cssclasses: [T, T] }, { cssclass: 3 }]) {
    assert.deepEqual(found(fm), [], JSON.stringify(fm));
    assert.equal(checkHint(checkClasses(fm)), null);
  }
});

test("a misspelt class is changed where it stands; the rest keeps its order, case and duplicates", () => {
  const fm = { title: "t", cssclasses: ["x", "Composure-Technical", "composure-mine", "x", "composure-tables-striped"] };
  assert.deepEqual(found(fm).map((f) => [f.kind, f.problem, f.fix]), [
    ["name", "“Composure-Technical” does nothing: class names are case-sensitive", `Change it to ${T}`],
    ["name", "“composure-tables-striped” does nothing: no such class", "Change it to composure-table-striped"],
  ]);
  assert.deepEqual(fixed(fm), { title: "t", cssclasses: ["x", T, "composure-mine", "x", "composure-table-striped"] });
  // Only the fix that was chosen.
  assert.deepEqual(fixed(fm, (f) => f.written === "Composure-Technical").cssclasses, ["x", T, "composure-mine", "x", "composure-tables-striped"]);
  // The same slip twice is one finding and leaves one class.
  assert.deepEqual(fixed({ cssclasses: ["composure-wider", "a", "composure-wider"] }).cssclasses, [W, "a"]);
});

test("a fix never changes which class is in effect: a misspelt second class of a family is removed", () => {
  const fm = { cssclasses: ["composure-portfolo", E] };
  assert.equal(found(fm)[0]?.fix, `Remove it: the note already has ${E}`);
  assert.deepEqual(fixed(fm).cssclasses, [E]);
  // Already there, spelt right.
  assert.deepEqual(fixed({ cssclasses: ["Composure-Technical", T] }).cssclasses, [T]);
  // Two misspelt classes of one family: the first is corrected.
  assert.deepEqual(fixed({ cssclasses: ["composure-portfolo", "composure-editoral"] }).cssclasses, [P]);
});

test("a conflict in each family keeps the class in effect", () => {
  const cases: Array<[string[], string, string[]]> = [
    [[T, "a", P], "Several style classes: Portfolio is in effect", ["a", P]],
    [[W, "composure-full", "composure-standard"], "Several width classes: Full width is in effect", ["composure-full"]],
    [["composure-properties-list", "composure-properties-strip"], "Several Properties layout classes: Strip is in effect", ["composure-properties-strip"]],
  ];
  for (const [cssclasses, problem, after] of cases) {
    const f = found({ cssclasses });
    assert.deepEqual(f.map((x) => [x.kind, x.problem]), [["conflict", problem]]);
    assert.deepEqual(fixed({ cssclasses }).cssclasses, after);
  }
});

test("a Composure class in the legacy cssclass moves to cssclasses; other classes there stay", () => {
  assert.deepEqual(fixed({ cssclass: T, tags: ["a"] }), { cssclasses: [T], tags: ["a"] });
  assert.deepEqual(fixed({ cssclass: `cards, ${T}, wide`, cssclasses: ["x"] }), { cssclass: "cards, wide", cssclasses: ["x", T] });
  assert.deepEqual(fixed({ cssclass: `cards ${T}` }), { cssclass: "cards", cssclasses: [T] });
  assert.deepEqual(fixed({ cssclass: ["cards", "composure-wider"] }), { cssclass: ["cards"], cssclasses: [W] });
  // The note's own class stays in effect.
  assert.deepEqual(fixed({ cssclass: T, cssclasses: [E] }), { cssclasses: [E] });
  // An empty cssclasses the fix has nothing to add to is left alone.
  assert.deepEqual(fixed({ cssclass: `${T} ${E}`, cssclasses: null }), { cssclasses: [T] });
});

test("several classes in one text value become a list", () => {
  const fm = { cssclasses: `${T} cards` };
  assert.deepEqual(found(fm).map((f) => f.kind), ["text"]);
  assert.deepEqual(fixed(fm).cssclasses, [T, "cards"]);
});

test("after every fix there is nothing left to fix, whatever the mix", () => {
  const mixes: FM[] = [
    { cssclasses: [T, P, "Composure-Editorial", "composure-wider", W, "x"], cssclass: "composure-full composure-striped cards" },
    { cssclasses: "Composure-Technical composure-wider", cssclass: E },
    { cssclasses: [], cssclass: [E, P, "composure-table-gird"] },
  ];
  for (const fm of mixes) assert.deepEqual(found(fixed(fm)), [], JSON.stringify(fm));
});

test("fixes are planned from the note as it is now", () => {
  const ids = new Set(found({ cssclasses: ["composure-wider"] }).map((f) => f.id));
  assert.deepEqual(planRepair({ cssclasses: [W] }, ids), { kind: "noop" });
  // A width added meanwhile changes the fix, so the one on screen is not made.
  assert.deepEqual(planRepair({ cssclasses: ["composure-wider", "composure-full"] }, ids), { kind: "noop" });
  assert.deepEqual(planRepair({ cssclasses: ["composure-wider"] }, new Set()), { kind: "noop" });
  assert.equal(planRepair({ cssclasses: "a, b" }, ids).kind, "refuse");
});

test("unsupported cssclasses are refused, not guessed at", () => {
  for (const cssclasses of [3, "a, b", [T, null], { a: 1 }]) {
    const c = checkClasses({ cssclasses, cssclass: T });
    assert.equal(c.ok, false);
    assert.equal(checkHint(c), null);
  }
});

test("the menu's hint names one class that does nothing, or counts them", () => {
  assert.equal(checkHint(checkClasses({ cssclasses: ["composure-wider"] })), "“composure-wider” does nothing");
  assert.equal(checkHint(checkClasses({ cssclasses: ["composure-wider"], cssclass: T })), "2 Composure classes do nothing");
  // A conflict has its own line in the menus.
  assert.equal(checkHint(checkClasses({ cssclasses: [T, P] })), null);
});

test("notices", () => {
  assert.equal(repairMessage({ kind: "write", fixed: 1, cssclasses: [T] }), "Composure classes: 1 problem fixed");
  assert.equal(repairMessage({ kind: "write", fixed: 2, cssclasses: [T] }), "Composure classes: 2 problems fixed");
  assert.equal(repairMessage({ kind: "noop" }), "Composure classes: nothing changed");
  assert.equal(repairMessage({ kind: "refuse", reason: "Because." }), "Because.");
});

test("telling properties from none", () => {
  for (const t of ["---\na: 1\n---\n", "---\r\na: [\r\n---\r\ntext", "---\na: 1\n\nb: 2\n---"]) assert.equal(hasFrontmatter(t), true, JSON.stringify(t));
  for (const t of ["", "text", "---\n---\n", "---\n\n---\n", "\n---\na: 1\n---\n", "---\na: 1\n"]) assert.equal(hasFrontmatter(t), false, JSON.stringify(t));
});
