#!/usr/bin/env node
// Release gate, run by .github/workflows/release.yml before anything is published.
// Usage: node scripts/release-check.ts <tag> <notes-out-file>
// Fails unless the tag is a plain semver version equal to manifest.json and package.json at the tagged
// commit (a stable version must also be in versions.json), and the changelog has a section for it.
// Writes that section to <notes-out-file> as the release notes and prints `prerelease=true|false`.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export interface ReleaseFiles {
  manifest: { version?: unknown };
  pkg: { version?: unknown };
  versions: Record<string, unknown>;
  changelog: string;
}

export interface ReleasePlan {
  version: string;
  prerelease: boolean;
  notes: string;
}

/** Returns the text under `## [version]` in a Keep a Changelog file, up to the next `## ` heading, or null. */
export function changelogSection(changelog: string, version: string): string | null {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith(`## [${version}]`));
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  if (end < 0) end = lines.length;
  // Link reference definitions at the end of the file ("[1.0.0]: https://…") are not notes.
  const body = lines.slice(start + 1, end).filter((l) => !/^\[[^\]]+\]:\s/.test(l)).join("\n").trim();
  return body === "" ? null : body;
}

/** Checks a tag against the release files and returns what to publish, or throws with every problem found. */
export function planRelease(tag: string, files: ReleaseFiles): ReleasePlan {
  const problems: string[] = [];
  const m = SEMVER.exec(tag);
  if (!m) {
    throw new Error(`Tag "${tag}" is not a version such as 1.0.0 or 1.0.0-beta.1 (no "v" prefix).`);
  }
  const prerelease = m[4] !== undefined;
  if (files.manifest.version !== tag) {
    problems.push(`manifest.json version is ${JSON.stringify(files.manifest.version)}, not "${tag}".`);
  }
  if (files.pkg.version !== tag) {
    problems.push(`package.json version is ${JSON.stringify(files.pkg.version)}, not "${tag}".`);
  }
  if (!prerelease && !(tag in files.versions)) {
    problems.push(`versions.json has no entry for "${tag}".`);
  }
  const notes = changelogSection(files.changelog, tag);
  if (notes === null) problems.push(`CHANGELOG.md has no non-empty "## [${tag}]" section.`);
  if (problems.length > 0) throw new Error(problems.join("\n"));
  return { version: tag, prerelease, notes: notes as string };
}

function readFiles(root: string): ReleaseFiles {
  const json = (name: string) => JSON.parse(readFileSync(join(root, name), "utf8"));
  return {
    manifest: json("manifest.json"),
    pkg: json("package.json"),
    versions: json("versions.json"),
    changelog: readFileSync(join(root, "CHANGELOG.md"), "utf8"),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [tag, out] = process.argv.slice(2);
  if (!tag || !out) {
    console.error("Usage: node scripts/release-check.ts <tag> <notes-out-file>");
    process.exit(2);
  }
  try {
    const plan = planRelease(tag, readFiles(resolve(import.meta.dirname, "..")));
    writeFileSync(out, plan.notes + "\n");
    console.log(`prerelease=${plan.prerelease}`);
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}
