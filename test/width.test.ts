import test from "node:test";
import assert from "node:assert/strict";
import {
  PRESENTATION, WIDTH, WIDTHS, WIDTH_CLASS, applyPlan, describeIn, planChange, planChangeIn,
} from "../src/core/presets.ts";
import { menuStateIn, outcomeMessageIn, tooltipIn, widthDefaultFrom } from "../src/core/menu.ts";

const S = "composure-standard";
const W = "composure-wide";
const F = "composure-full";
const T = "composure-technical";

test("the width family owns exactly the three width classes, Full over Wider over Standard", () => {
  assert.deepEqual([...WIDTHS], ["standard", "wide", "full"]);
  assert.deepEqual(WIDTH_CLASS, { standard: S, wide: W, full: F });
  assert.deepEqual([...WIDTH.owned].sort(), [F, S, W]);
  assert.deepEqual([...WIDTH.priority], ["full", "wide", "standard"]);
  assert.equal(WIDTH.owned.has(T), false);
  assert.equal(PRESENTATION.owned.has(W), false);
  assert.deepEqual(WIDTH.label, { standard: "Standard", wide: "Wider", full: "Full width" });
});

test("describing a note's width", () => {
  assert.deepEqual(describeIn(WIDTH, [T]), { explicit: null, effective: "standard", conflict: false, owned: [] });
  assert.deepEqual(describeIn(WIDTH, [T, W], "full"), { explicit: "wide", effective: "wide", conflict: false, owned: [W] });
  const d = describeIn(WIDTH, [W, "x", F, S]);
  assert.equal(d.explicit, "full");
  assert.equal(d.conflict, true);
  assert.deepEqual(d.owned, [W, F, S]);
  assert.equal(describeIn(WIDTH, [], "wide").effective, "wide");
});

test("choosing a width changes only width classes", () => {
  assert.deepEqual(planChangeIn(WIDTH, [T, "keep"], "wide"), { kind: "write", next: [T, "keep", W], removed: [], added: W });
  assert.deepEqual(planChangeIn(WIDTH, [W, T, F], "full"), { kind: "write", next: [F, T], removed: [W], added: null });
  assert.deepEqual(planChangeIn(WIDTH, [T, W], "wide"), { kind: "noop" });
  assert.deepEqual(planChangeIn(WIDTH, undefined, "standard"), { kind: "write", next: [S], removed: [], added: S });
});

test("Use default width removes only width classes", () => {
  assert.deepEqual(planChangeIn(WIDTH, [T, W], "default"), { kind: "write", next: [T], removed: [W], added: null });
  assert.deepEqual(planChangeIn(WIDTH, [W], "default"), { kind: "write", next: undefined, removed: [W], added: null });
  assert.deepEqual(planChangeIn(WIDTH, [T], "default"), { kind: "noop" });
});

test("presentation and width are independent", () => {
  assert.deepEqual(planChange([W, "composure-editorial"], "technical"), { kind: "write", next: [W, T], removed: ["composure-editorial"], added: T });
  assert.deepEqual(planChange([W], "default"), { kind: "noop" });
  const fm: Record<string, unknown> = { cssclasses: [T] };
  const plan = planChangeIn(WIDTH, fm.cssclasses, "full");
  applyPlan(fm, plan);
  assert.deepEqual(fm.cssclasses, [T, F]);
});

test("unsupported values are refused for widths too", () => {
  assert.equal(planChangeIn(WIDTH, 3, "wide").kind, "refuse");
  assert.equal(planChangeIn(WIDTH, "a, b", "wide").kind, "refuse");
});

test("the vault default width from the theme's body classes", () => {
  assert.equal(widthDefaultFrom([], true), "standard");
  assert.equal(widthDefaultFrom(["composure-default-width-wide"], true), "wide");
  assert.equal(widthDefaultFrom(["composure-default-width-full", "composure-default-technical"], true), "full");
  assert.equal(widthDefaultFrom(["composure-default-width-full"], false), "standard");
});

test("the width menu lists three widths and ticks the one in effect", () => {
  const s = menuStateIn(WIDTH, [T], "standard");
  assert.deepEqual(s.entries.map((e) => e.title), ["Standard", "Wider", "Full width"]);
  assert.deepEqual(s.entries.filter((e) => e.checked).map((e) => e.choice), ["standard"]);
  assert.deepEqual(s.notes, []);
  assert.deepEqual(menuStateIn(WIDTH, [], "full").entries.filter((e) => e.checked).map((e) => e.choice), ["full"]);
  assert.deepEqual(menuStateIn(WIDTH, [], "wide").entries.filter((e) => e.checked).map((e) => e.choice), ["wide"]);
  const w = menuStateIn(WIDTH, [W], "full");
  assert.deepEqual(w.entries.filter((e) => e.checked).map((e) => e.choice), ["wide"]);
});

test("width tooltips", () => {
  assert.equal(tooltipIn(WIDTH, [T], "standard"), "Width: Standard (default)");
  assert.equal(tooltipIn(WIDTH, [F], "standard"), "Width: Full width");
});

test("several width classes are a conflict, shown and not repaired", () => {
  const s = menuStateIn(WIDTH, [S, F], "standard");
  assert.deepEqual(s.notes, ["Several width classes: Full width is in effect"]);
  assert.deepEqual(s.entries.filter((e) => e.checked).map((e) => e.choice), ["full"]);
  assert.deepEqual(menuStateIn(WIDTH, 7, "standard").notes, ["This note's cssclasses can't be changed here"]);
});

test("width notices", () => {
  assert.equal(outcomeMessageIn(WIDTH, { kind: "write", next: [W], removed: [], added: W }, "wide", "standard"), "Width: Wider");
  assert.equal(outcomeMessageIn(WIDTH, { kind: "noop" }, "full", "standard"), "Already Full width; nothing changed");
  assert.equal(outcomeMessageIn(WIDTH, { kind: "write", next: undefined, removed: [W], added: null }, "default", "standard"), "Width: default (Standard)");
  assert.equal(outcomeMessageIn(WIDTH, { kind: "noop" }, "default", "wide"), "Already the default (Wider); nothing changed");
});
