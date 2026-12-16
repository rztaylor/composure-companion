# Plan: CCP-2 release workflow

Release automation needs a plan (`.agents/facts/planning.md`). Deleted when CCP-2 closes; lasting decisions are in `docs/decisions.md`.

## Design

- `.github/workflows/release.yml` on pushed tags `*.*.*`. Gate first (`node scripts/release-check.ts <tag> <notes>`), then `npm ci`, `npm test`, `npm run build`, then `gh release create <tag> main.js manifest.json --verify-tag --notes-file <notes>` with `--prerelease --latest=false` for hyphenated versions, `--latest` otherwise.
- The gate is a pure function (`planRelease`, `changelogSection`) with unit tests; the CLI wrapper only reads the files.
- Permissions: workflow `contents: read`; the job `contents: write`. Checkout without persisted credentials. Built-in token only.

## Verification (needs the owner's go-ahead: it publishes to the public repository)

1. On a throwaway branch, bump to `0.1.1-beta.1` with a changelog section; push tag `0.1.1-beta.1`. Expect a pre-release, not latest, with `main.js` and `manifest.json`.
2. Install it with BRAT in the Composure test vault (BRAT is not installed there yet); screenshot.
3. Push a tag that does not match the manifest (`0.1.2-beta.1` on the same commit); expect the run to fail at the gate with no release.
4. Delete both test releases and tags and the throwaway branch.
