# Release

- Never released. First release (owner, 2026-12-12): `1.0.0`, after the theme's 1.0.0. An id cannot change after submission: `composure-companion`, name "Composure Companion".
- Directory (official docs, 2026-12-12): reads `manifest.json` at HEAD of the default branch's root; installs download `main.js`, `manifest.json` and optional `styles.css` from the GitHub release whose tag equals the manifest `version` (`x.y.z`). `versions.json` maps plugin versions to `minAppVersion`. Ids must not contain `obsidian`; description at most 250 characters, ending with a period; command ids must not repeat the plugin id; `fundingUrl` only for donations. Submission is at community.obsidian.md, not a pull request.
- `minAppVersion` `1.4.4` (`FileManager.processFrontMatter`), from research (COM-35); tested on 1.15.1 only. The Properties fold uses private internals behind a feature check.
- Beta testing before release: BRAT installs from this repository's release assets.
- Tag format: exactly the manifest `version`, no `v` prefix (`1.0.0`); pre-releases `x.y.z-beta.n` for BRAT. Bump `manifest.json`, `package.json` and `versions.json` together.
- Changelog: `CHANGELOG.md`, Keep a Changelog; release notes come from its section for the version.
- Validation before a release: `npm ci`, `npm test`, `npm run build`, then a load check in the Composure test vault.
- Release workflow: not yet written (CCP-2). Until then there are no releases and no assets; never upload `main.js` by hand.
- Support boundary: tested on Obsidian 1.15.1, macOS desktop. Other platforms are untested until beta testers report.
