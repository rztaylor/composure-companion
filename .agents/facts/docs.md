# Documentation

- British English in documentation; American spelling in code identifiers.
- `README.md`: user guide and boundary document (what the plugin owns and does not own, the `cssclasses` values it accepts, layout, known limits). Update it with any change of behaviour or layout.
- `CONTRIBUTING.md`: contributor notes (setup, checks, testing in the vault, branches and pull requests, releasing).
- `CHANGELOG.md`: user-facing and release changes only, Keep a Changelog format, under `[Unreleased]` until a release. Repository and tooling changes that users cannot notice get no entry.
- `docs/decisions.md`: decision log, newest first, each entry naming its ticket.
- `docs/plans/<ticket-id>-<slug>.md`: implementation plans, only when `planning.md` asks for one; deleted at closure.
- Product intent and the theme's specs live in the Composure repository (`docs/dev/specs/`); link to them rather than copying.
- Agent instructions: `AGENTS.md` and `.agents/facts/*.md`.
- `docs/listing.md`: the community directory listing (texts, icon, pictures) and how to retake the pictures in `docs/media/listing/`. The directory holds the only other copy, so change this file with it.
