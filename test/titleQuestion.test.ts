import test from "node:test";
import assert from "node:assert/strict";
import { shouldAskTitle, TITLE_ANSWERS, TITLE_SETTING } from "../src/core/titleQuestion.ts";
import { settingById, withValue } from "../src/core/themeSettings.ts";

const setting = settingById(TITLE_SETTING);

test("the answers cover the theme's Page title options, one each, the theme's default first", () => {
  assert.ok(setting.kind === "choice");
  assert.deepEqual(TITLE_ANSWERS.map((a) => a.value), setting.options.map((o) => o.value));
  assert.equal(TITLE_ANSWERS[0]?.value, setting.default);
});

test("the file name answer keeps the theme's default; the heading answer makes the title quiet", () => {
  const [file, heading] = TITLE_ANSWERS;
  assert.deepEqual(withValue({}, setting, file!.value), {});
  assert.deepEqual(withValue({}, setting, heading!.value), { [TITLE_SETTING]: "composure-title-quiet" });
});

test("asked once, and not when Page title has been changed already", () => {
  assert.equal(shouldAskTitle(false, {}), true);
  assert.equal(shouldAskTitle(false, { "composure-callouts-monochrome": true }), true);
  assert.equal(shouldAskTitle(true, {}), false);
  assert.equal(shouldAskTitle(false, { [TITLE_SETTING]: "composure-title-quiet" }), false);
});
