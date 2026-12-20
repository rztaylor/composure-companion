import test from "node:test";
import assert from "node:assert/strict";
import { menuStateIn, outcomeMessageIn, tooltipIn } from "../src/core/menu.ts";
import { applyPlan, describeIn, planChangeIn, PRESENTATION, PROPERTIES, PROPERTIES_LAYOUTS, WIDTH } from "../src/core/presets.ts";
import { settingById, type ChoiceSetting } from "../src/core/themeSettings.ts";

const L = "composure-properties-list";
const S = "composure-properties-strip";
const T = "composure-technical";

const checked = (raw: unknown) => menuStateIn(PROPERTIES, raw, "vault").entries.filter((e) => e.checked).map((e) => e.choice);

test("the Properties layout: the vault setting (no class), list or strip", () => {
  assert.deepEqual([...PROPERTIES_LAYOUTS], ["vault", "list", "strip"]);
  assert.deepEqual([...PROPERTIES.owned].sort(), [L, S]);
  assert.equal(PROPERTIES.classOf.vault, null);
  assert.deepEqual(menuStateIn(PROPERTIES, undefined, "vault").entries.map((e) => e.title), ["Vault setting", "List", "Strip"]);
  // The note classes are not the vault setting's body classes.
  assert.equal(PROPERTIES.owned.has("composure-properties-display-strip"), false);
});

test("the vault setting's classes are the contract's; the note classes are not in it", () => {
  const s = settingById("composure-properties-display") as ChoiceSetting;
  assert.equal(s.kind, "choice");
  assert.equal(s.default, "composure-properties-display-list");
  assert.deepEqual(s.options.map((o) => o.value), ["composure-properties-display-list", "composure-properties-display-strip"]);
});

test("the menu ticks the note's class, or Vault setting without one", () => {
  assert.deepEqual(checked(undefined), ["vault"]);
  assert.deepEqual(checked([T]), ["vault"]);
  assert.deepEqual(checked([T, L]), ["list"]);
  assert.deepEqual(checked(S), ["strip"]);
  // Both classes: the theme shows the strip, and the menu says so.
  assert.deepEqual(checked([L, S]), ["strip"]);
  assert.deepEqual(menuStateIn(PROPERTIES, [L, S], "vault").notes, ["Several Properties layout classes: Strip is in effect"]);
});

test("list and strip exclude each other; Vault setting removes both", () => {
  assert.deepEqual(planChangeIn(PROPERTIES, [T], "strip"), { kind: "write", next: [T, S], removed: [], added: S });
  assert.deepEqual(planChangeIn(PROPERTIES, [T, L, "a"], "strip"), { kind: "write", next: [T, S, "a"], removed: [L], added: S });
  assert.deepEqual(planChangeIn(PROPERTIES, [S, T, L], "list"), { kind: "write", next: [L, T], removed: [S], added: null });
  assert.deepEqual(planChangeIn(PROPERTIES, [T, S], "vault"), { kind: "write", next: [T], removed: [S], added: null });
  assert.deepEqual(planChangeIn(PROPERTIES, [L, S], "vault"), { kind: "write", next: undefined, removed: [L, S], added: null });
});

test("nothing to change writes nothing", () => {
  assert.deepEqual(planChangeIn(PROPERTIES, undefined, "vault"), { kind: "noop" });
  assert.deepEqual(planChangeIn(PROPERTIES, [T], "vault"), { kind: "noop" });
  assert.deepEqual(planChangeIn(PROPERTIES, [T, S], "strip"), { kind: "noop" });
  assert.deepEqual(planChangeIn(PROPERTIES, L, "list"), { kind: "noop" });
});

test("the other families leave the Properties classes alone, and the other way round", () => {
  assert.deepEqual(planChangeIn(PRESENTATION, [S, T], "everyday"), { kind: "write", next: [S], removed: [T], added: null });
  assert.deepEqual(planChangeIn(WIDTH, [L], "full"), { kind: "write", next: [L, "composure-full"], removed: [], added: "composure-full" });
  assert.deepEqual(planChangeIn(PROPERTIES, [T, "composure-wide"], "vault"), { kind: "noop" });
  assert.equal(describeIn(PRESENTATION, [S]).effective, "everyday");
  const fm: Record<string, unknown> = { title: "x", cssclasses: [T] };
  applyPlan(fm, planChangeIn(PROPERTIES, fm.cssclasses, "strip"));
  assert.deepEqual(fm, { title: "x", cssclasses: [T, S] });
});

test("refuses what it cannot read", () => {
  assert.equal(planChangeIn(PROPERTIES, 3, "strip").kind, "refuse");
  assert.equal(planChangeIn(PROPERTIES, "a, b", "vault").kind, "refuse");
});

test("notices and the Vault setting is not a default", () => {
  assert.equal(outcomeMessageIn(PROPERTIES, { kind: "write", next: [S], removed: [], added: S }, "strip", "vault"), "Properties: Strip");
  assert.equal(outcomeMessageIn(PROPERTIES, { kind: "write", next: undefined, removed: [S], added: null }, "vault", "vault"), "Properties: Vault setting");
  assert.equal(outcomeMessageIn(PROPERTIES, { kind: "noop" }, "list", "vault"), "Properties already List; nothing changed");
  assert.equal(tooltipIn(PROPERTIES, [], "vault"), "Properties: Vault setting");
});
