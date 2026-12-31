import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_STYLE_SETTING, defaultStyleOf,
  allSettings,
  bodyChanges,
  bodyState,
  CONTRACT,
  contractNames,
  EMPTY_STATE,
  normalizeThemeValues,
  optionLabel,
  changedTitles,
  parseContract,
  settingById,
  shownValue,
  withValue,
  type ChoiceSetting,
  type StyleToggleSetting,
  type ThemedColourSetting,
  type ThemeValues,
  type VariableChoiceSetting,
} from "../src/core/themeSettings.ts";
import { PRESETS } from "../src/core/presets.ts";

const clone = () => structuredClone(CONTRACT) as unknown as Record<string, any>;

test("the pinned contract parses and is version 2", () => {
  assert.equal(CONTRACT.version, 2);
  assert.ok(allSettings(CONTRACT).length > 0);
});

test("a contract the plugin would apply wrongly is refused", () => {
  const bad = (edit: (c: Record<string, any>) => void, why: RegExp) => {
    const c = clone();
    edit(c);
    assert.throws(() => parseContract(c), why);
  };
  bad((c) => (c.version = 1), /version 1/);
  bad((c) => (c.sections[0].settings[0].kind = "slider"), /unknown kind/);
  bad((c) => (c.sections[0].settings[0].default = "composure-nope"), /not an option/);
  bad((c) => c.sections[0].settings.push({ ...c.sections[0].settings[0] }), /duplicate id/);
  bad((c) => (c.sections.flatMap((x: any) => x.settings).find((s: any) => s.kind === "variable-choice").variable = "--x"), /variable --x/);
});

test("nothing stored means nothing on body", () => {
  assert.deepEqual(bodyState({}, "light"), EMPTY_STATE);
  assert.deepEqual(bodyState({}, "dark"), EMPTY_STATE);
});

test("every setting at its default adds no class or variable", () => {
  let values: ThemeValues = {};
  for (const s of allSettings(CONTRACT)) {
    if (s.kind === "choice" || s.kind === "variable-choice") values = withValue(values, s, s.default);
    if (s.kind === "toggle") values = withValue(values, s, false);
    if (s.kind === "style-toggle") values = withValue(values, s, s.default ?? []);
    if (s.kind === "themed-colour") values = withValue(values, s, { light: s.default.light.toUpperCase(), dark: s.default.dark });
  }
  assert.deepEqual(values, {});
  assert.deepEqual(bodyState(values, "light"), EMPTY_STATE);
});

test("each choice option adds exactly its class, and the default none", () => {
  for (const s of allSettings(CONTRACT)) {
    if (s.kind !== "choice") continue;
    for (const o of s.options) {
      const state = bodyState(withValue({}, s, o.value), "light");
      assert.deepEqual(state, { classes: o.value === s.default ? [] : [o.value], variables: {} }, `${s.id} = ${o.value}`);
    }
  }
});

test("a toggle adds its class while on", () => {
  for (const s of allSettings(CONTRACT)) {
    if (s.kind !== "toggle") continue;
    assert.deepEqual(bodyState(withValue({}, s, true), "dark").classes, [s.class]);
    assert.deepEqual(withValue({ [s.id]: true }, s, false), {});
  }
});

test("a variable choice writes its variable, except at the default", () => {
  for (const s of allSettings(CONTRACT)) {
    if (s.kind !== "variable-choice") continue;
    for (const o of s.options) {
      const vars: Record<string, string> = bodyState(withValue({}, s, o.value), "light").variables;
      assert.deepEqual(vars, o.value === s.default ? {} : { [s.variable]: o.value });
    }
  }
});

test("a themed colour writes the current mode's colour only", () => {
  const link = settingById("composure-user-link") as ThemedColourSetting;
  const v = withValue({}, link, { light: "#AA0000", dark: link.default.dark });
  assert.deepEqual(v, { "composure-user-link": { light: "#aa0000" } });
  assert.deepEqual(bodyState(v, "light").variables, { [link.variable]: "#aa0000" });
  assert.deepEqual(bodyState(v, "dark").variables, {});
  const both = withValue({}, link, { light: "#aa0000", dark: "#00bb00" });
  assert.deepEqual(bodyState(both, "dark").variables, { [link.variable]: "#00bb00" });
  assert.deepEqual(shownValue(v, link), { light: "#aa0000", dark: link.default.dark });
  // Not a hex colour: ignored.
  assert.deepEqual(withValue({}, link, { light: "red" }), {});
});

test("stored values are cleaned: unknown ids, bad values and defaults dropped", () => {
  const font = settingById("composure-font") as ChoiceSetting;
  const spacing = settingById("composure-user-line-spacing") as VariableChoiceSetting;
  const raw = {
    "composure-font": "composure-font-system",
    "composure-default": "composure-default-editorial",
    "composure-user-line-spacing": "0.7",
    "composure-callouts-monochrome": "yes",
    "composure-embed-seamless": true,
    "not-a-setting": "x",
    "composure-body-size-info": "x",
  };
  assert.deepEqual(normalizeThemeValues(raw), { "composure-font": "composure-font-system", "composure-style-embed-seamless": [...PRESETS] });
  assert.deepEqual(normalizeThemeValues(null), {});
  assert.equal(shownValue({}, font), font.default);
  assert.equal(shownValue({}, spacing), "0");
});

test("body changes touch only what the plugin applied", () => {
  const a = { classes: ["composure-font-system", "composure-embed-seamless"], variables: { "--composure-user-link": "#aa0000" } };
  const b = { classes: ["composure-embed-seamless", "composure-title-quiet"], variables: { "--composure-user-link": "#bb0000", "--composure-user-width-scale": "1.3" } };
  assert.deepEqual(bodyChanges(a, b), {
    addClasses: ["composure-title-quiet"],
    removeClasses: ["composure-font-system"],
    setVariables: { "--composure-user-link": "#bb0000", "--composure-user-width-scale": "1.3" },
    removeVariables: [],
  });
  assert.deepEqual(bodyChanges(b, EMPTY_STATE), {
    addClasses: [],
    removeClasses: b.classes,
    setVariables: {},
    removeVariables: ["--composure-user-link", "--composure-user-width-scale"],
  });
  assert.deepEqual(bodyChanges(b, b), { addClasses: [], removeClasses: [], setVariables: {}, removeVariables: [] });
});

test("every name the plugin can apply is in the contract", () => {
  const names = contractNames();
  const values: ThemeValues = {};
  for (const s of allSettings(CONTRACT)) {
    if (s.kind === "choice") values[s.id] = s.options.find((o) => o.value !== s.default)!.value;
    if (s.kind === "variable-choice") values[s.id] = s.options.find((o) => o.value !== s.default)!.value;
    if (s.kind === "toggle") values[s.id] = true;
    if (s.kind === "style-toggle") values[s.id] = PRESETS.filter((p) => s.classes[p]);
    if (s.kind === "themed-colour") values[s.id] = { light: "#111111", dark: "#222222" };
  }
  for (const mode of ["light", "dark"] as const) {
    const state = bodyState(values, mode);
    for (const c of state.classes) assert.ok(names.classes.has(c), c);
    for (const v of Object.keys(state.variables)) assert.ok(names.variables.has(v), v);
  }
});

// COM-113: no setting overrides a note style's own width, so the plugin reads none.
test("the contract has no per-style width setting, nor the default note style's first id", () => {
  for (const id of ["composure-default", "composure-default-width", ...PRESETS.map((p) => `composure-width-${p}`)]) {
    assert.throws(() => settingById(id), id);
  }
});

test("a value stored for the first Default note style setting (before COM-92) is dropped, so an old choice does not come back", () => {
  const values = normalizeThemeValues({ "composure-default": "composure-default-technical", "composure-serif-font": "composure-serif-font-system" });
  assert.deepEqual(values, { "composure-serif-font": "composure-serif-font-system" });
  for (const mode of ["light", "dark"] as const) {
    assert.deepEqual(bodyState(values, mode).classes, ["composure-serif-font-system"]);
    assert.ok(!bodyState(normalizeThemeValues({ "composure-default": "composure-default-portfolio" }), mode).classes.some((c) => c.startsWith("composure-default")));
  }
});

test("a style toggle keeps the note styles it is on for, each with its own class on body", () => {
  const grid = settingById("composure-style-table-grid");
  const centre = settingById("composure-style-table-center");
  let values = withValue({}, grid, ["editorial", "technical", "bogus", "technical"]);
  assert.deepEqual(values, { "composure-style-table-grid": ["technical", "editorial"] });
  values = withValue(values, centre, ["technical", "everyday", "editorial", "portfolio"]);
  assert.deepEqual(values["composure-style-table-center"], [...PRESETS]);
  assert.deepEqual(bodyState(values, "light").classes, ["composure-technical-table-grid", "composure-editorial-table-grid", "composure-technical-table-center"]);
  assert.deepEqual(changedTitles(values, [grid, centre]), ["Gridlines (Technical, Editorial)", "Centred (Technical)"]);
  assert.deepEqual(withValue(values, grid, []), { "composure-style-table-center": [...PRESETS] });
  // On by default in three styles: off everywhere is a choice, and each such style's class switches it off.
  values = withValue({}, centre, []);
  assert.deepEqual(values, { "composure-style-table-center": [] });
  assert.deepEqual(normalizeThemeValues(values), values);
  assert.deepEqual(shownValue({}, centre as StyleToggleSetting), ["everyday", "editorial", "portfolio"]);
  assert.deepEqual(shownValue(values, centre as StyleToggleSetting), []);
  assert.deepEqual(bodyState(values, "light").classes, ["composure-everyday-table-left", "composure-editorial-table-left", "composure-portfolio-table-left"]);
  assert.deepEqual(changedTitles(values, [centre]), ["Centred (Everyday, Editorial, Portfolio)"]);
  assert.deepEqual(withValue(values, centre, ["portfolio", "editorial", "everyday"]), {}, "back at the default nothing is stored");
  assert.deepEqual(normalizeThemeValues({ "composure-style-table-grid": true, "composure-style-table-small": "technical" }), {});
});

test("Seamless embedded notes, saved as one switch, is on for every note style; a later choice per style wins", () => {
  assert.deepEqual(normalizeThemeValues({ "composure-embed-seamless": true }), { "composure-style-embed-seamless": [...PRESETS] });
  assert.deepEqual(normalizeThemeValues({ "composure-embed-seamless": false }), {});
  assert.deepEqual(normalizeThemeValues({ "composure-embed-seamless": true, "composure-style-embed-seamless": ["technical"] }), { "composure-style-embed-seamless": ["technical"] });
});

test("the default note style comes from the theme's setting; Everyday when it is not set", () => {
  assert.equal(settingById(DEFAULT_STYLE_SETTING).kind, "choice");
  assert.equal(defaultStyleOf({}), "everyday");
  const setting = settingById(DEFAULT_STYLE_SETTING);
  assert.ok(setting.kind === "choice");
  assert.deepEqual(setting.options.map((o) => defaultStyleOf(withValue({}, setting, o.value))).sort(), [...PRESETS].sort());
  assert.deepEqual(bodyState(withValue({}, setting, "composure-default-technical"), "light").classes, ["composure-default-technical"]);
});

test("stored values for settings the theme removed are dropped; the others keep their values", () => {
  const old = {
    "composure-default-width": "composure-default-width-wide",
    "composure-width-technical": "composure-width-technical-standard",
    "composure-h2-treatment": "composure-h2-band",
    "composure-callouts-layout": "composure-callouts-bare",
    "composure-table-align": "composure-tables-start",
    "composure-heading-font": "composure-heading-font-text",
    "composure-title": "composure-title-ruled",
    "composure-serif-font": "composure-serif-font-system",
    "composure-palette-light": "composure-palette-light-graphite",
  };
  const values = normalizeThemeValues(old);
  assert.deepEqual(values, { "composure-serif-font": "composure-serif-font-system", "composure-palette-light": "composure-palette-light-graphite" });
  assert.deepEqual(bodyState(values, "light").classes.sort(), ["composure-palette-light-graphite", "composure-serif-font-system"]);
});

test("a menu marks the default option, unless its label already names the default", () => {
  const sans = settingById("composure-font") as ChoiceSetting;
  assert.deepEqual(sans.options.map((o) => optionLabel(sans, o)), ["Inter (default)", "Public Sans (built in)", "System font"]);
  const spacing = settingById("composure-user-line-spacing") as VariableChoiceSetting;
  assert.equal(optionLabel(spacing, spacing.options.find((o) => o.value === spacing.default)!), "Note style default");
  const serif = settingById("composure-serif-font") as ChoiceSetting;
  assert.equal(optionLabel(serif, serif.options[0]!), "Source Serif 4 (built in, default)");
});

test("a group names the settings changed in it, in order", () => {
  const settings = CONTRACT.sections.find((s) => s.id === "composure-section-text")!.settings;
  assert.deepEqual(changedTitles({}, settings), []);
  const values = normalizeThemeValues({ "composure-user-line-spacing": "0.1", "composure-serif-font": "composure-serif-font-system" });
  assert.deepEqual(changedTitles(values, settings), ["Serif", "Line spacing"]);
});

test("the contract's groups are the owner's arrangement (CCP-35)", () => {
  assert.deepEqual(CONTRACT.sections.map((s) => [s.title, s.settings.map((x) => x.title)]), [
    ["Essentials", ["Default note style", "Page title", "Properties display", "Light palette", "Dark palette"]],
    ["Tables and embeds", ["Row numbers", "Stripes", "Gridlines", "Aligned figures", "Small text", "No wrapping", "Centred", "Wide tables", "Seamless embeds"]],
    ["Page elements", ["Monochrome callouts", "Diagram alignment"]],
    ["Fonts and text", ["Sans-serif", "Serif", "Text width", "Line spacing"]],
    ["Colours", ["Light background contrast", "Dark background contrast", "Link colour"]],
  ]);
});
