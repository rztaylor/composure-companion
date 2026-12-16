import test from "node:test";
import assert from "node:assert/strict";
import { changelogSection, planRelease, type ReleaseFiles } from "../scripts/release-check.ts";

const CHANGELOG = `# Changelog

## [Unreleased]

## [1.0.0-beta.1] - 2027-01-04

### Added

- Beta thing.

## [1.0.0] - 2027-01-10

### Added

- Stable thing.

## [0.9.0]

[1.0.0]: https://github.com/rztaylor/composure-companion/releases/tag/1.0.0
`;

const files = (version: string, over: Partial<ReleaseFiles> = {}): ReleaseFiles => ({
  manifest: { version },
  pkg: { version },
  versions: { "1.0.0": "1.4.4" },
  changelog: CHANGELOG,
  ...over,
});

test("changelog section is the text under the version's heading", () => {
  assert.equal(changelogSection(CHANGELOG, "1.0.0-beta.1"), "### Added\n\n- Beta thing.");
  assert.equal(changelogSection(CHANGELOG, "1.0.0"), "### Added\n\n- Stable thing.");
});

test("a missing or empty section is null, and a prefix does not match another version", () => {
  assert.equal(changelogSection(CHANGELOG, "2.0.0"), null);
  assert.equal(changelogSection(CHANGELOG, "Unreleased"), null);
  assert.equal(changelogSection(CHANGELOG, "0.9.0"), null);
  assert.equal(changelogSection(CHANGELOG, "1.0"), null);
});

test("a stable tag equal to every version file is published as latest", () => {
  assert.deepEqual(planRelease("1.0.0", files("1.0.0")), {
    version: "1.0.0", prerelease: false, notes: "### Added\n\n- Stable thing.",
  });
});

test("a hyphenated tag is a pre-release and needs no versions.json entry", () => {
  const plan = planRelease("1.0.0-beta.1", files("1.0.0-beta.1"));
  assert.equal(plan.prerelease, true);
  assert.equal(plan.notes, "### Added\n\n- Beta thing.");
});

test("a tag that differs from manifest.json is refused", () => {
  assert.throws(() => planRelease("1.0.0", files("1.0.0", { manifest: { version: "0.1.0" } })), /manifest\.json version is "0\.1\.0"/);
});

test("a tag that differs from package.json is refused", () => {
  assert.throws(() => planRelease("1.0.0", files("1.0.0", { pkg: { version: "0.1.0" } })), /package\.json/);
});

test("a stable tag missing from versions.json is refused", () => {
  assert.throws(() => planRelease("1.0.0", files("1.0.0", { versions: {} })), /versions\.json/);
});

test("a tag without a changelog section is refused", () => {
  assert.throws(() => planRelease("1.0.1", files("1.0.1", { versions: { "1.0.1": "1.4.4" } })), /CHANGELOG\.md/);
});

test("tags that are not plain versions are refused", () => {
  for (const tag of ["v1.0.0", "1.0", "1.0.0.0", "01.0.0", "1.0.0-", "latest"]) {
    assert.throws(() => planRelease(tag, files(tag)), /is not a version/, tag);
  }
});

test("every problem is reported at once", () => {
  assert.throws(
    () => planRelease("1.0.1", files("0.1.0", { versions: {} })),
    (e: Error) => e.message.split("\n").length === 4,
  );
});
