import test from "node:test";
import assert from "node:assert/strict";
import { TOGGLES, TOGGLE_CLASS, planToggles, toggleStateOf, type Toggle } from "../src/core/toggles.ts";
import { applyPlan } from "../src/core/presets.ts";

const N = "composure-table-numbers";
const S = "composure-table-striped";
const G = "composure-table-grid";
const SEAM = "composure-embed-seamless";
const T = "composure-technical";

const none = (): Record<Toggle, boolean> => Object.fromEntries(TOGGLES.map((t) => [t, false])) as Record<Toggle, boolean>;
const want = (...on: Toggle[]) => ({ ...none(), ...Object.fromEntries(on.map((t) => [t, true])) });

test("the eight toggles and their classes, in the theme's order", () => {
  assert.deepEqual([...TOGGLES], ["numbers", "striped", "grid", "tabular", "small", "nowrap", "center", "seamless"]);
  assert.equal(TOGGLE_CLASS.numbers, N);
  assert.equal(TOGGLE_CLASS.center, "composure-table-center");
  assert.equal(TOGGLE_CLASS.seamless, SEAM);
});

test("state: which toggles a note has", () => {
  const s = toggleStateOf([T, S, "x", SEAM]);
  assert.ok(s.ok);
  if (s.ok) assert.deepEqual(TOGGLES.filter((t) => s.on[t]), ["striped", "seamless"]);
  const e = toggleStateOf(undefined);
  assert.ok(e.ok && TOGGLES.every((t) => !e.on[t]));
  const scalar = toggleStateOf(`${N} ${G}`);
  assert.ok(scalar.ok && scalar.on.numbers && scalar.on.grid);
  assert.equal(toggleStateOf(3).ok, false);
});

test("turning toggles on appends them in order, keeping everything else", () => {
  assert.deepEqual(planToggles([T, "x"], want("grid", "numbers")), {
    kind: "write", next: [T, "x", N, G], removed: [], added: null,
  });
});

test("turning a toggle off removes every copy; others keep place, case and duplicates", () => {
  const p = planToggles(["a", S, "a", "Composure-Table-Striped", S, T], want());
  assert.equal(p.kind, "write");
  if (p.kind === "write") {
    assert.deepEqual(p.next, ["a", "a", "Composure-Table-Striped", T]);
    assert.deepEqual(p.removed, [S]);
  }
});

test("combining on and off in one plan", () => {
  const p = planToggles([N, T], want("striped", "seamless"));
  assert.equal(p.kind, "write");
  if (p.kind === "write") assert.deepEqual(p.next, [T, S, SEAM]);
});

test("no net change is a no-op, also for a scalar with several classes", () => {
  assert.deepEqual(planToggles([T, S], want("striped")), { kind: "noop" });
  assert.deepEqual(planToggles(undefined, want()), { kind: "noop" });
  assert.deepEqual(planToggles(null, want()), { kind: "noop" });
  assert.deepEqual(planToggles(`${T} ${S}`, want("striped")), { kind: "noop" });
});

test("a change to a scalar writes a list", () => {
  const p = planToggles(`${T} ${S}`, want());
  assert.equal(p.kind, "write");
  if (p.kind === "write") assert.deepEqual(p.next, [T]);
  const q = planToggles(T, want("grid"));
  assert.ok(q.kind === "write" && q.next !== undefined && q.next.join() === [T, G].join());
});

test("nothing left removes the property", () => {
  const p = planToggles([S], want());
  assert.equal(p.kind, "write");
  const fm: Record<string, unknown> = { cssclasses: [S], title: "t" };
  applyPlan(fm, p);
  assert.deepEqual(fm, { title: "t" });
});

test("unsupported values are refused", () => {
  assert.equal(planToggles({ a: 1 }, want("grid")).kind, "refuse");
  assert.equal(planToggles("a, b", want()).kind, "refuse");
});
