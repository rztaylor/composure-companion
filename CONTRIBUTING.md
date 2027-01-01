# Contributing

Composure Companion is a small Obsidian plugin for the [Composure](https://github.com/rztaylor/Composure) theme. Read [docs/boundary.md](docs/boundary.md) first: it says what the plugin owns, what it does not, and how the code is laid out. What the plugin does for a person is in the [README](README.md) and the [user guide](docs/user/Guide.md).

## Setup

Node 24 (as CI) or Node 22.18 or later.

```bash
make setup
make check
make lint
```

`make` lists every command. `make check` is what CI runs: `make test`, then `make build`. `make test` runs the unit tests of `src/core/`. `make build` type-checks, then bundles `main.js`. `make watch` rebuilds on change. `make lint` runs Obsidian's own lint rules, as the community directory's review does; it installs them in a scratch folder, because they do not support this project's TypeScript yet. One warning is expected (the settings page does not use Obsidian 1.13's declared settings; `docs/decisions.md`, CCP-35). `main.js` is build output and is never committed.

## Rules of the code

- `src/core/` is pure logic with no `obsidian` imports, and every change to it comes with tests in `test/`.
- `src/ui/` is thin wiring, checked in the app.
- Notes are written only by `src/ui/write.ts`, only after an explicit choice, and never when nothing changes.
- CSS goes in `styles.css`; never add a `<style>` element, which Obsidian's review refuses.
- No network, telemetry or polling. Everything registered is removed when the plugin is disabled.
- Check the installed Obsidian and its current official docs before relying on a selector or API, and guard anything that is not public API.

## Testing in Obsidian

Test only in the Composure test vault, never in a vault you use. With a Composure checkout beside this one:

```bash
make run
```

That installs the theme and this plugin from the branches checked out and opens the vault, or reloads it. `make install` only builds the plugin and copies `main.js`, `manifest.json` and `styles.css` into `../Composure/composure-test-vault/.obsidian/plugins/composure-companion/`. Set `COMPOSURE_VAULT` to use another test vault. Enable the plugin under Settings → Community plugins (or in `eval`: `app.plugins.enablePluginAndSave('composure-companion')`). To try a build in another test vault, copy the same three files into `<vault>/.obsidian/plugins/composure-companion/`. Screenshots of Obsidian are the evidence of a manual check: say which app version, platform, mode and view each one shows.

## The theme's settings contract

The theme settings page is built from `src/core/settings-contract.json`, a copy of `settings-contract.json` in the [Composure](https://github.com/rztaylor/Composure) repository; `src/core/settings-contract.pin.json` names the theme commit it was copied from. The plugin never fetches the contract. When the theme changes it:

1. Copy the theme's `settings-contract.json` at the new commit over `src/core/settings-contract.json`, unchanged.
2. Put that full commit id in `settings-contract.pin.json`. The commit must be on GitHub (CI checks out the theme there).
3. Run `make test`. `test/contract-pin.test.ts` compares the copy with the theme at the pinned commit, using `COMPOSURE_THEME_DIR` or `../Composure` (skipped locally without a checkout; required in CI). `test/themeSettings.test.ts` and the check when the plugin loads refuse a contract version or setting kind the plugin does not know.
4. A new contract `version` means a plugin built for the old one would be wrong: update `src/core/themeSettings.ts` (and `CONTRACT_VERSION`) before the copy.

## Branches and pull requests

- Never push to `main`. Work on a branch named for the ticket (`CCP-12-short-name`) and open a pull request whose title starts with the ticket id.
- Keep commits small and reviewable. CI (`make check`) must pass.
- Update the user guide (`docs/user/Guide.md`) when behaviour changes, the README when a newcomer should see the change, `docs/boundary.md` when ownership or layout changes, `CHANGELOG.md` for changes users notice, and `docs/decisions.md` for decisions and deviations. Pictures are retaken as `docs/media/README.md` says.

## Releasing

The first release, 1.0.0, was published on 2026-12-22, and 1.0.1 the same day; 1.0.2 followed on 2026-12-23 and 1.0.3 on 2026-12-24. The plugin is released independently of the theme (neither waits for the other). Pushing a version tag runs `.github/workflows/release.yml`, which checks the tag, runs `make check`, and publishes a GitHub release with `main.js`, `manifest.json` and `styles.css` attached. Obsidian's directory and BRAT install from those assets. Never upload `main.js` by hand.

### A release

1. On a branch, set the new version in `manifest.json` and `package.json`, and add it to `versions.json` with its `minAppVersion`.
2. In `CHANGELOG.md`, rename `[Unreleased]` to `## [1.2.0] - YYYY-MM-DD` and start a new empty `[Unreleased]` above it. That section becomes the release notes.
3. Open a pull request; once it is merged, tag the merge commit on `main` with exactly the version (no `v`) and push the tag:

   ```bash
   git tag 1.2.0 && git push origin 1.2.0
   ```

The workflow refuses, and publishes nothing, when the tag is not a plain version, differs from `manifest.json` or `package.json` at the tagged commit, is a release missing from `versions.json`, or has no `CHANGELOG.md` section.

### A beta for BRAT

A pre-release tag such as `1.2.0-beta.1` publishes a GitHub pre-release that is not marked latest, so Obsidian's directory keeps offering the last release while testers install the beta with [BRAT](https://github.com/TfTHacker/obsidian42-brat) (Add beta plugin, `rztaylor/composure-companion`; pick the version to pin it).

1. On a branch (`release/1.2.0-beta.1`), set `manifest.json` and `package.json` to the beta version. Do not add it to `versions.json`.
2. Add a `## [1.2.0-beta.1] - YYYY-MM-DD` section to `CHANGELOG.md` saying what to test.
3. Tag the branch's commit and push the tag. Do not merge the version bump into `main`: the directory reads `manifest.json` from `main`, and must not see a beta version there.
