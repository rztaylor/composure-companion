import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * The plugin's copy of the theme's settings contract must be the theme's file at the pinned commit.
 * The theme checkout is COMPOSURE_THEME_DIR, or ../Composure beside this repository. CI checks the theme out at
 * the pinned commit and sets CONTRACT_PIN_REQUIRED, so there a missing checkout fails instead of skipping.
 */
const root = resolve(import.meta.dirname, "..");
const pin = JSON.parse(readFileSync(join(root, "src/core/settings-contract.pin.json"), "utf8")) as { commit: string; path: string };
const copy = readFileSync(join(root, "src/core/settings-contract.json"), "utf8");
const themeDir = resolve(process.env.COMPOSURE_THEME_DIR ?? join(root, "..", "Composure"));
const required = !!process.env.CONTRACT_PIN_REQUIRED;

function atPin(): string | null {
  if (!existsSync(join(themeDir, ".git"))) return null;
  try {
    return execFileSync("git", ["-C", themeDir, "show", `${pin.commit}:${pin.path}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
}

test("the contract copy is the theme's file at the pinned commit", (t) => {
  assert.match(pin.commit, /^[0-9a-f]{40}$/, "pin a full commit id");
  const theirs = atPin();
  if (theirs === null) {
    if (required) assert.fail(`no theme commit ${pin.commit} in ${themeDir}`);
    t.skip(`theme commit ${pin.commit.slice(0, 7)} not found in ${themeDir}; set COMPOSURE_THEME_DIR`);
    return;
  }
  assert.equal(copy, theirs, `src/core/settings-contract.json differs from ${pin.path} at ${pin.commit.slice(0, 7)}`);
});
