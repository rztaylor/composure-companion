#!/usr/bin/env node
// Run Obsidian's lint rules (eslint-plugin-obsidianmd), as the community directory's scan does, on src/.
// They cannot run in the project itself: typescript-eslint does not support the project's TypeScript 7.
// So this copies src/, tsconfig.json, manifest.json and LICENSE into a scratch folder, installs eslint 9,
// typescript-eslint 8, TypeScript 6 and the plugin there, and lints with the plugin's recommended config.
// The directory's scan is stricter than that config (CCP-40), so the rules it was seen to add are turned on
// below, and styles.css is checked for the two things it reported there.
// Exit code: 0 with no errors (warnings are reported), 1 with errors.
//
//   node scripts/obsidian-lint.mjs [--keep]    --keep leaves the scratch folder, for a second look
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const keep = process.argv.includes("--keep");
const dir = mkdtempSync(join(tmpdir(), "plugin-obsidian-lint-"));
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
// The project's own dependencies first, so an import of a package it does not list is reported.
const DEPS = {
  ...pkg.devDependencies,
  eslint: "^9",
  "typescript-eslint": "^8",
  typescript: "^6",
  "eslint-plugin-obsidianmd": "^0.6",
  obsidian: "latest",
  "@types/node": "^24",
};

try {
  for (const f of ["src", "tsconfig.json", "manifest.json", "LICENSE"]) cpSync(join(root, f), join(dir, f), { recursive: true });
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "plugin-obsidian-lint", private: true, type: "module", devDependencies: DEPS }, null, 2));
  writeFileSync(join(dir, "eslint.config.mjs"), `import tseslint from "typescript-eslint";
import obsidianmd from "eslint-plugin-obsidianmd";

export default tseslint.config(
  ...obsidianmd.configs.recommended,
  {
    files: ["src/**/*.ts"],
    languageOptions: { parser: tseslint.parser, parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      "@typescript-eslint/no-misused-promises": "warn",
      // An option is given because a severity alone would keep the recommended exception for display().
      "@typescript-eslint/no-deprecated": ["warn", { allow: [] }],
      "no-restricted-syntax": ["warn", { selector: "Identifier[name='globalThis']", message: "Avoid using 'globalThis'." }],
    },
  },
);
`);
  console.log(`Installing the lint tools in ${dir} …`);
  execFileSync(npm, ["install", "--silent", "--no-audit", "--no-fund"], { cwd: dir, stdio: "inherit" });
  const run = spawnSync(join(dir, "node_modules", ".bin", "eslint"), ["src"], { cwd: dir, stdio: "inherit" });
  process.exitCode = run.status ?? 1;
  const css = readFileSync(join(root, "styles.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  css.split("\n").forEach((line, i) => {
    for (const bad of ["!important", ":has("]) if (line.includes(bad)) console.log(`styles.css:${i + 1}  warning  Avoid ${bad}`);
  });
} finally {
  if (keep) console.log(`Scratch folder kept: ${dir}`);
  else rmSync(dir, { recursive: true, force: true });
}
