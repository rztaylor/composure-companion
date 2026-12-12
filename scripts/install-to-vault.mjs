#!/usr/bin/env node
// Copies the built plugin into the repository's test vault so Obsidian can load it.
// Only ever writes inside composure-test-vault/.obsidian/plugins/composure-companion/ (ignored by git).
import { copyFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const plugin = resolve(import.meta.dirname, "..");
const dest = join(plugin, "..", "composure-test-vault", ".obsidian", "plugins", "composure-companion");
mkdirSync(dest, { recursive: true });
for (const name of ["main.js", "manifest.json"]) copyFileSync(join(plugin, name), join(dest, name));
console.log(`Installed Composure Companion into ${dest}`);
