import assert from "node:assert/strict";
import { test } from "node:test";
import { layoutLabel, layoutPreview, planNoteOptions } from "../src/core/noteOptions.ts";
import type { PropertiesLayout } from "../src/core/presets.ts";
import { TOGGLES, toggleStateOf, type Toggle } from "../src/core/toggles.ts";

const LIST = "composure-properties-list";
const STRIP = "composure-properties-strip";
const GRID = "composure-table-grid";
const E = "composure-editorial";

/** The result of changing `raw`: the switches it has, with `flip` turned over, and the layout (null: not touched). */
const plan = (raw: unknown, layout: PropertiesLayout | null, ...flip: Toggle[]) => {
  const state = toggleStateOf(raw);
  assert.ok(state.ok);
  const toggles = Object.fromEntries(TOGGLES.map((t) => [t, state.on[t] !== flip.includes(t)])) as Record<Toggle, boolean>;
  const p = planNoteOptions(raw, { toggles, layout });
  return p.kind === "write" ? p.next : p.kind;
};

test("the switches and the Properties layout are saved together", () => {
  assert.deepEqual(plan(undefined, "strip", "grid"), [GRID, STRIP]);
  assert.deepEqual(plan(["a", E, LIST, GRID], "strip", "grid"), ["a", E, STRIP]);
  assert.deepEqual(plan([GRID, LIST], "vault", "grid"), undefined, "nothing left: the property goes");
});

test("either can change alone, and nothing is written when neither does", () => {
  assert.deepEqual(plan([E], "list"), [E, LIST]);
  assert.deepEqual(plan([E, STRIP], null, "grid"), [E, STRIP, GRID]);
  assert.equal(plan([E, STRIP], null), "noop");
  assert.equal(plan([E, STRIP], "strip"), "noop");
  assert.deepEqual(plan([E, STRIP], "strip", "grid"), [E, STRIP, GRID]);
});

test("two layout classes are left alone until a layout is chosen", () => {
  assert.deepEqual(plan([LIST, STRIP], null, "grid"), [LIST, STRIP, GRID]);
  assert.deepEqual(plan([LIST, STRIP], "list"), [LIST]);
});

test("everything removed is reported, and a value that can't be read is refused", () => {
  const off = Object.fromEntries(TOGGLES.map((t) => [t, t === "center"])) as Record<Toggle, boolean>;
  const p = planNoteOptions([GRID, LIST], { toggles: off, layout: "vault" });
  assert.deepEqual(p.kind === "write" && p.removed, [GRID, LIST]);
  assert.equal(planNoteOptions(7, { toggles: off, layout: "list" }).kind, "refuse");
});

test("the preview shows one layout class or neither", () => {
  assert.deepEqual(layoutPreview("strip"), [[LIST, false], [STRIP, true]]);
  assert.deepEqual(layoutPreview("vault"), [[LIST, false], [STRIP, false]]);
});

test("Vault setting says what the vault's setting is", () => {
  assert.equal(layoutLabel("vault", {}), "Vault setting (List)");
  assert.equal(layoutLabel("vault", { "composure-properties-display": "composure-properties-display-strip" }), "Vault setting (Strip)");
  assert.equal(layoutLabel("strip", {}), "Strip");
});
