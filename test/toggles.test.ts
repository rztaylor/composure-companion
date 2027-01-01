import test from "node:test";
import assert from "node:assert/strict";
import { OFF_CLASS, OPT_OUT_CLASS, previewClasses, TOGGLES, TOGGLE_CLASS, TOGGLE_INFO, planToggles, toggleSetting, toggleStateOf, vaultOf, type Toggle } from "../src/core/toggles.ts";
import { applyPlan, PRESETS } from "../src/core/presets.ts";
import { settingById } from "../src/core/themeSettings.ts";

const N = "composure-table-numbers";
const S = "composure-table-striped";
const G = "composure-table-grid";
const SEAM = "composure-embed-seamless";
const T = "composure-technical";

const none = (): Record<Toggle, boolean> => Object.fromEntries(TOGGLES.map((t) => [t, false])) as Record<Toggle, boolean>;
const want = (...on: Toggle[]) => ({ ...none(), ...Object.fromEntries(on.map((t) => [t, true])) });
const C = "composure-table-center";
const L = "composure-table-left";
const W = "composure-table-wide";
const K = "composure-table-contained";

test("the nine toggles and their classes, in the theme's order", () => {
  assert.deepEqual([...TOGGLES], ["numbers", "striped", "grid", "tabular", "small", "nowrap", "center", "wide", "seamless"]);
  assert.equal(TOGGLE_CLASS.numbers, N);
  assert.equal(TOGGLE_CLASS.center, "composure-table-center");
  assert.equal(TOGGLE_CLASS.seamless, SEAM);
});

test("state: which toggles a note has", () => {
  const s = toggleStateOf([T, S, "x", SEAM]);
  assert.ok(s.ok);
  if (s.ok) assert.deepEqual(TOGGLES.filter((t) => s.on[t]), ["striped", "seamless"]);
  const scalar = toggleStateOf(`${N} ${G}`);
  assert.ok(scalar.ok && scalar.on.numbers && scalar.on.grid);
  assert.equal(toggleStateOf(3).ok, false);
});

// CCP-58: the panel showed Centred as off on notes whose tables are centred by their style.
test("a note without classes has what its style does by itself", () => {
  const on = (raw: unknown) => {
    const s = toggleStateOf(raw);
    assert.ok(s.ok);
    return TOGGLES.filter((t) => s.on[t]);
  };
  assert.deepEqual(on(undefined), ["center"]);
  assert.deepEqual(on(["composure-editorial"]), ["center"]);
  assert.deepEqual(on(["composure-portfolio"]), ["center", "wide"]);
  assert.deepEqual(on([T]), []);
  assert.deepEqual(on(["composure-portfolio", L, K]), []);
  assert.deepEqual(on([T, C, W]), ["center", "wide"]);
  assert.deepEqual(on(["composure-portfolio", "composure-table-plain"]), ["center", "wide"], "the opt-out leaves them alone");
  assert.deepEqual(on([C, L, W, K]), ["center", "wide"], "with both classes the theme's on class wins");
});

test("Centred and Wide tables write one class, and none for what the style gives", () => {
  const next = (raw: unknown, ...on: Toggle[]) => {
    const p = planToggles(raw, want(...on));
    return p.kind === "write" ? p.next : p.kind;
  };
  assert.deepEqual(next(undefined), [L]);
  assert.deepEqual(next([L], "center"), undefined);
  assert.deepEqual(next(["composure-portfolio"], "center"), ["composure-portfolio", K]);
  assert.deepEqual(next([T], "center", "wide"), [T, C, W]);
  assert.deepEqual(next([T, C], "wide"), [T, W]);
  assert.deepEqual(next([C, L]), [L]);
  assert.equal(next([C], "center"), "noop", "a class typed by hand stays");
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
  assert.deepEqual(planToggles(undefined, want("center")), { kind: "noop" });
  assert.deepEqual(planToggles(null, want("center")), { kind: "noop" });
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
  const p = planToggles([S], want("center"));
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

test("each toggle has a setting for every note style in the contract", () => {
  for (const t of TOGGLES) {
    const s = settingById(toggleSetting(t));
    assert.ok(s.kind === "style-toggle", t);
    assert.deepEqual(Object.keys(s.classes).sort(), [...PRESETS].sort(), t);
    assert.equal(s.title, TOGGLE_INFO[t].label, "the panel and the settings name it alike");
  }
});

test("a note has what the vault switches on for its style, unless it opts out, and its own classes", () => {
  assert.deepEqual(onIn(undefined), ["striped", "grid"], "the default note style counts");
  assert.deepEqual(onIn([T, N]), ["numbers", "striped", "grid"]);
  assert.deepEqual(onIn([E]), ["center", "seamless"]);
  assert.deepEqual(onIn(["composure-portfolio"]), ["center", "wide"]);
  assert.deepEqual(onIn(["composure-everyday"]), ["center"]);
  assert.deepEqual(onIn([T, PLAIN]), []);
  assert.deepEqual(onIn([T, PLAIN, G]), ["grid"]);
  assert.deepEqual(onIn([E, FRAMED]), ["center"]);
  assert.deepEqual(onIn([E, PLAIN]), ["center", "seamless"], "the table opt-out says nothing about embeds");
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
  assert.deepEqual(plan([E, PLAIN], "numbers", "center", "seamless"), [E, PLAIN, N]);
  assert.deepEqual(plan([E], "center"), [E, FRAMED]);
  assert.deepEqual(plan([E, FRAMED], "center", "seamless"), [E]);
});

test("whatever the note and the vault have, the note ends with exactly what was wanted, and nothing else changes", () => {
  const raws: unknown[] = [undefined, null, [], [T], [E, "x", "x"], [T, PLAIN], [T, PLAIN, G, "a"], [G, S, T], [E, FRAMED, SEAM], ["composure-everyday", PLAIN, N], [C, L, "a", W], ["composure-portfolio", K, K], `${T} ${S}`, [FRAMED]];
  const vaults = [vaultOf({}), VAULT, vaultOf(Object.fromEntries(TOGGLES.map((t) => [toggleSetting(t), [...PRESETS]]))), vaultOf(Object.fromEntries(TOGGLES.map((t) => [toggleSetting(t), []])))];
  const mine = new Set([...Object.values(TOGGLE_CLASS), ...Object.values(OPT_OUT_CLASS), ...Object.values(OFF_CLASS)]);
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
  assert.deepEqual([...tables].filter(([, on]) => on).map(([c]) => c), [PLAIN, G, L, K]);
  assert.equal(tables.get(C), false);
});
