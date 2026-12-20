import test from "node:test";
import assert from "node:assert/strict";
import {
  PRESENTATION, WIDTH, WIDTH_DEFAULT, WIDTHS, WIDTH_CLASS, applyPlan, describeIn, planChange, planChangeIn,
} from "../src/core/presets.ts";
import { menuStateIn, noteWidthDefault, outcomeMessageIn, tooltipIn, widthDefaultFrom } from "../src/core/menu.ts";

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

test("the note style's default width (\"default\") removes only width classes", () => {
  assert.deepEqual(planChangeIn(WIDTH, [T, W], "default"), { kind: "write", next: [T], removed: [W], added: null });
  assert.deepEqual(planChangeIn(WIDTH, [W], "default"), { kind: "write", next: undefined, removed: [W], added: null });
  assert.deepEqual(planChangeIn(WIDTH, [T], "default"), { kind: "noop" });
});

test("note style and width are independent", () => {
  assert.deepEqual(planChange([W, "composure-editorial"], "technical"), { kind: "write", next: [W, T], removed: ["composure-editorial"], added: T });
  assert.deepEqual(planChange([W], "everyday"), { kind: "noop" });
  const fm: Record<string, unknown> = { cssclasses: [T] };
  const plan = planChangeIn(WIDTH, fm.cssclasses, "full");
  applyPlan(fm, plan);
  assert.deepEqual(fm.cssclasses, [T, F]);
});

test("unsupported values are refused for widths too", () => {
  assert.equal(planChangeIn(WIDTH, 3, "wide").kind, "refuse");
  assert.equal(planChangeIn(WIDTH, "a, b", "wide").kind, "refuse");
});

test("each note style's own default width: Technical Wider, Everyday, Editorial and Portfolio Standard", () => {
  assert.deepEqual(WIDTH_DEFAULT, { everyday: "standard", technical: "wide", editorial: "standard", portfolio: "standard" });
  assert.equal(widthDefaultFrom([], true, "everyday"), "standard");
  assert.equal(widthDefaultFrom(["composure-width-everyday-full"], true, "everyday"), "full");
  assert.equal(widthDefaultFrom(["composure-width-everyday-full"], true, "editorial"), "standard");
  assert.equal(WIDTH.themeDefault, WIDTH_DEFAULT[PRESENTATION.themeDefault]);
  assert.equal(widthDefaultFrom([], true, "technical"), "wide");
  assert.equal(widthDefaultFrom([], true, "editorial"), "standard");
  assert.equal(widthDefaultFrom([], true, "portfolio"), "standard");
});

test("a note style's width setting on body overrides its default, and only for that style", () => {
  const body = ["composure-width-technical-standard", "composure-width-portfolio-full"];
  assert.equal(widthDefaultFrom(body, true, "technical"), "standard");
  assert.equal(widthDefaultFrom(body, true, "portfolio"), "full");
  assert.equal(widthDefaultFrom(body, true, "editorial"), "standard");
  assert.equal(widthDefaultFrom(["composure-width-editorial-wide"], true, "editorial"), "wide");
  assert.equal(widthDefaultFrom(["composure-width-technical-wide"], true, "technical"), "wide");
  // Not active: the theme's defaults, whatever is left on body.
  assert.equal(widthDefaultFrom(body, false, "technical"), "wide");
  assert.equal(widthDefaultFrom(body, false, "portfolio"), "standard");
});

test("the old vault-wide width classes are no longer read", () => {
  assert.equal(widthDefaultFrom(["composure-default-width-full"], true, "editorial"), "standard");
  assert.equal(widthDefaultFrom(["composure-default-width-standard"], true, "technical"), "wide");
});

test("a note's default width follows its effective note style", () => {
  assert.equal(noteWidthDefault([], true, [T]), "wide");
  assert.equal(noteWidthDefault([], true, ["composure-editorial"]), "standard");
  assert.equal(noteWidthDefault([], true, "composure-portfolio"), "standard");
  // No style class: Everyday's width. The removed Default note style's classes are no longer read.
  assert.equal(noteWidthDefault([], true, undefined), "standard");
  assert.equal(noteWidthDefault(["composure-default-technical"], true, []), "standard");
  assert.equal(noteWidthDefault(["composure-width-everyday-wide"], true, ["x", W]), "wide");
  assert.equal(noteWidthDefault(["composure-width-technical-full"], true, null), "standard");
  assert.equal(noteWidthDefault(["composure-width-everyday-full"], true, null), "full");
  // Several style classes follow the theme's priority (Portfolio first).
  assert.equal(noteWidthDefault([], true, [T, "composure-portfolio"]), "standard");
  // Unreadable cssclasses: Everyday's width.
  assert.equal(noteWidthDefault(["composure-width-everyday-full"], true, 3), "full");
  // Not active: the theme's own defaults, Technical still opens Wider.
  assert.equal(noteWidthDefault(["composure-width-everyday-full"], false, []), "standard");
  assert.equal(noteWidthDefault([], false, [T]), "wide");
});

test("the width menu ticks the note style's default width for a note without a width class", () => {
  const ticked = (raw: unknown, body: string[] = []) =>
    menuStateIn(WIDTH, raw, noteWidthDefault(body, true, raw)).entries.filter((e) => e.checked).map((e) => e.choice);
  assert.deepEqual(ticked([T]), ["wide"]);
  assert.deepEqual(ticked(["composure-editorial"]), ["standard"]);
  assert.deepEqual(ticked(["composure-portfolio"]), ["standard"]);
  assert.deepEqual(ticked([T], ["composure-width-technical-standard"]), ["standard"]);
  assert.deepEqual(ticked([T, S]), ["standard"]);
  assert.equal(tooltipIn(WIDTH, [T], noteWidthDefault([], true, [T])), "Width: Wider (default)");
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
  assert.equal(outcomeMessageIn(WIDTH, { kind: "noop" }, "full", "standard"), "Width already Full width; nothing changed");
  assert.equal(outcomeMessageIn(WIDTH, { kind: "write", next: undefined, removed: [W], added: null }, "default", "standard"), "Width: the note style's default (Standard)");
  assert.equal(outcomeMessageIn(WIDTH, { kind: "noop" }, "default", "wide"), "Width already the note style's default (Wider); nothing changed");
});
