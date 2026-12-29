import test from "node:test";
import assert from "node:assert/strict";
import { OPT_OUT_CLASS, previewClasses, TOGGLES, TOGGLE_CLASS, TOGGLE_INFO, planToggles, toggleSetting, toggleStateOf, vaultOf, type Toggle } from "../src/core/toggles.ts";
import { applyPlan, PRESETS } from "../src/core/presets.ts";
import { settingById } from "../src/core/themeSettings.ts";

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

// ---------- what the vault switches on for each note style (CCP-55) ----------

const PLAIN = "composure-table-plain";
const FRAMED = "composure-embed-framed";
const E = "composure-editorial";
/** Gridlines and stripes for Technical, seamless embeds for Editorial; notes without a style are Technical. */
const VAULT = vaultOf({
  "composure-default-style": "composure-default-technical",
  "composure-style-table-grid": ["technical"],
  "composure-style-table-striped": ["technical"],
  "composure-style-embed-seamless": ["editorial"],
});
const onIn = (raw: unknown, vault = VAULT) => {
  const s = toggleStateOf(raw, vault);
  assert.ok(s.ok);
  return TOGGLES.filter((t) => s.on[t]);
};

test("each toggle has a setting per note style in the contract; Centred for Technical alone", () => {
  for (const t of TOGGLES) {
    const s = settingById(toggleSetting(t));
    assert.ok(s.kind === "style-toggle", t);
    assert.deepEqual(Object.keys(s.classes).sort(), t === "center" ? ["technical"] : [...PRESETS].sort(), t);
    assert.equal(s.title, TOGGLE_INFO[t].label, "the panel and the settings name it alike");
  }
});

test("a note has what the vault switches on for its style, unless it opts out, and its own classes", () => {
  assert.deepEqual(onIn(undefined), ["striped", "grid"], "the default note style counts");
  assert.deepEqual(onIn([T, N]), ["numbers", "striped", "grid"]);
  assert.deepEqual(onIn([E]), ["seamless"]);
  assert.deepEqual(onIn(["composure-portfolio"]), []);
  assert.deepEqual(onIn(["composure-everyday"]), []);
  assert.deepEqual(onIn([T, PLAIN]), []);
  assert.deepEqual(onIn([T, PLAIN, G]), ["grid"]);
  assert.deepEqual(onIn([E, FRAMED]), []);
  assert.deepEqual(onIn([E, PLAIN]), ["seamless"], "the table opt-out says nothing about embeds");
});

test("a note writes only what it needs beyond the vault's choices", () => {
  const plan = (raw: unknown, ...on: Toggle[]) => {
    const p = planToggles(raw, want(...on), VAULT);
    return p.kind === "write" ? p.next : p.kind;
  };
  assert.equal(plan([T], "striped", "grid"), "noop");
  assert.deepEqual(plan([T], "striped", "grid", "numbers"), [T, N]);
  // One of the vault's looks off: opt out and name the rest.
  assert.deepEqual(plan([T], "grid"), [T, PLAIN, G]);
  assert.deepEqual(plan([T, N], "numbers"), [T, N, PLAIN]);
  assert.deepEqual(plan([T]), [T, PLAIN]);
  // Back on: the opt-out goes, and the classes that were needed only beside it.
  assert.deepEqual(plan([T, PLAIN, G], "striped", "grid"), [T]);
  assert.deepEqual(plan([PLAIN], "striped", "grid"), undefined);
  // A class the note named by itself stays, though the vault has it too.
  assert.deepEqual(plan([T, G], "striped", "grid", "numbers"), [T, G, N]);
  // An opt-out with nothing to opt out of was typed by hand: it stays.
  assert.deepEqual(plan([E, PLAIN], "numbers", "seamless"), [E, PLAIN, N]);
  assert.deepEqual(plan([E]), [E, FRAMED]);
  assert.deepEqual(plan([E, FRAMED], "seamless"), [E]);
});

test("whatever the note and the vault have, the note ends with exactly what was wanted, and nothing else changes", () => {
  const raws: unknown[] = [undefined, null, [], [T], [E, "x", "x"], [T, PLAIN], [T, PLAIN, G, "a"], [G, S, T], [E, FRAMED, SEAM], ["composure-everyday", PLAIN, N], `${T} ${S}`, [FRAMED]];
  const vaults = [vaultOf({}), VAULT, vaultOf(Object.fromEntries(TOGGLES.map((t) => [toggleSetting(t), [...PRESETS]])))];
  const mine = new Set([...Object.values(TOGGLE_CLASS), ...Object.values(OPT_OUT_CLASS)]);
  const others = (list: unknown) => (typeof list === "string" ? list.split(" ") : ((list ?? []) as string[])).filter((c) => !mine.has(c));
  for (const vault of vaults) {
    for (const raw of raws) {
      for (let bits = 0; bits < 2 ** TOGGLES.length; bits++) {
        const on = TOGGLES.filter((_, i) => bits & (1 << i));
        const p = planToggles(raw, want(...on), vault);
        assert.notEqual(p.kind, "refuse");
        const after = p.kind === "write" ? p.next : raw;
        assert.deepEqual(onIn(after, vault), on, `${JSON.stringify(raw)} to ${on.join()}`);
        assert.deepEqual(others(after), others(raw));
        if (p.kind === "write") assert.equal(planToggles(after, want(...on), vault).kind, "noop");
      }
    }
  }
});

test("the preview shows exactly what is wanted, whatever the vault has", () => {
  assert.deepEqual(previewClasses("Embeds", want("seamless")), [[FRAMED, true], [SEAM, true]]);
  const tables = new Map(previewClasses("Tables", want("grid")));
  assert.equal(tables.get(PLAIN), true);
  assert.deepEqual([...tables].filter(([, on]) => on).map(([c]) => c), [PLAIN, G]);
});
