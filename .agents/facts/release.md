# Release

- Never released. First release (owner, 2026-12-12): `1.0.0`, after the theme's 1.0.0. An id cannot change after submission: `composure-companion`, name "Composure Companion".
- Directory (official docs, 2026-12-12): reads `manifest.json` at HEAD of the default branch's root; installs download `main.js`, `manifest.json` and optional `styles.css` from the GitHub release whose tag equals the manifest `version` (`x.y.z`). `versions.json` maps plugin versions to `minAppVersion`. Ids must not contain `obsidian`; description at most 250 characters, ending with a period; command ids must not repeat the plugin id; `fundingUrl` only for donations. Submission is at community.obsidian.md, not a pull request.
- `minAppVersion` `1.4.4` (`FileManager.processFrontMatter`), from research (COM-35); tested on 1.15.1 only. The Properties fold uses private internals behind a feature check.
- Beta testing before release: BRAT installs from this repository's release assets.
