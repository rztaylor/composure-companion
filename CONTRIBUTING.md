# Contributing

Composure Companion is a small Obsidian plugin for the [Composure](https://github.com/rztaylor/Composure) theme. Read [README.md](README.md) first: it says what the plugin owns, what it does not, and how the code is laid out.

## Setup

Node 24 (as CI) or Node 22.18 or later.

```bash
npm ci
npm test
npm run build
```

`npm test` runs the unit tests of `src/core/`. `npm run build` type-checks, then bundles `main.js`. `npm run dev` rebuilds on change. `main.js` is build output and is never committed.

## Rules of the code

- `src/core/` is pure logic with no `obsidian` imports, and every change to it comes with tests in `test/`.
- `src/ui/` is thin wiring, checked in the app.
- Notes are written only by `src/ui/write.ts`, only after an explicit choice, and never when nothing changes.
- No network, telemetry or polling. Everything registered is removed when the plugin is disabled.
- Check the installed Obsidian and its current official docs before relying on a selector or API, and guard anything that is not public API.

## Testing in Obsidian

Test only in the Composure test vault, never in a vault you use. With a Composure checkout beside this one:

```bash
npm run vault
```

That builds and copies `main.js` and `manifest.json` into `../Composure/composure-test-vault/.obsidian/plugins/composure-companion/`. Set `COMPOSURE_VAULT` to use another test vault. Enable the plugin under Settings → Community plugins. Screenshots of Obsidian are the evidence of a manual check: say which app version, platform, mode and view each one shows.

## Branches and pull requests

- Never push to `main`. Work on a branch named for the ticket (`CCP-12-short-name`) and open a pull request whose title starts with the ticket id.
- Keep commits small and reviewable. CI (`npm ci`, `npm test`, `npm run build`) must pass.
- Update `README.md` when behaviour changes, `CHANGELOG.md` for changes users notice, and `docs/decisions.md` for decisions and deviations.

## Releasing

Not released yet. The first release is 1.0.0, released independently of the theme (neither waits for the other). The tag must equal the `version` in `manifest.json` (`1.0.0`, no `v`). The release workflow and its steps are being added in CCP-2; see `.agents/facts/release.md`.
