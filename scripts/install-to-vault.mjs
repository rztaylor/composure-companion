#!/usr/bin/env node
// Copies the built plugin into the Composure test vault so Obsidian can load it.
// The vault is COMPOSURE_VAULT, or composure-test-vault/ in a Composure checkout beside this repository.
// Only ever writes inside <vault>/.obsidian/plugins/composure-companion/.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const plugin = resolve(import.meta.dirname, "..");
const vault = resolve(process.env.COMPOSURE_VAULT ?? join(plugin, "..", "Composure", "composure-test-vault"));
if (!existsSync(join(vault, ".obsidian"))) {
  console.error(`No Obsidian vault at ${vault}.`);
  console.error("Clone Composure beside this repository, or set COMPOSURE_VAULT to a test vault folder.");
  process.exit(1);
}
const dest = join(vault, ".obsidian", "plugins", "composure-companion");
mkdirSync(dest, { recursive: true });
for (const name of ["main.js", "manifest.json", "styles.css"]) copyFileSync(join(plugin, name), join(dest, name));
console.log(`Installed Composure Companion into ${dest}`);
