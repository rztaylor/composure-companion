# Documentation

- British English in documentation; American spelling in code identifiers.
- `README.md`: the homepage (CCP-44), shown in Obsidian's plugin browser, in the community directory under the pictures and on GitHub: hero picture, pitch, install, a tour with one picture and a few sentences per feature, "Nothing is locked in", quick start, the main known limits, manual install. Not a manual. Its pictures need absolute `https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/…` addresses (relative ones do not show in the plugin browser), so a new picture shows only once it is on `main`. Keep the heading "What Obsidian's serializer may change": the released plugin's several-notes confirmation links to it.
- `docs/user/Guide.md`: the full user guide: every menu, command and setting, the Properties rules, what is written and when, the `cssclasses` values accepted, every known limit. Update it with any change of behaviour; update the README too when the change is one a newcomer should see. Relative picture paths are fine there.
- `docs/boundary.md`: the boundary document for contributors: what the plugin owns and does not own, how the safety rules are kept in code, the layout of `src/`, the relationship to the theme. Update it with any change of ownership or layout.
- `docs/media/README.md`: what each picture shows and how to retake it. `docs/media/guide/` holds the guide's and README's captures (in git); `docs/media/listing/captures/` is ignored by git, so never link to it.
- `CONTRIBUTING.md`: contributor notes (setup, checks, testing in the vault, branches and pull requests, releasing).
- `CHANGELOG.md`: user-facing and release changes only, Keep a Changelog format, under `[Unreleased]` until a release. Repository and tooling changes that users cannot notice get no entry.
- `docs/decisions.md`: decision log, newest first, each entry naming its ticket.
- `docs/plans/<ticket-id>-<slug>.md`: implementation plans, only when `planning.md` asks for one; deleted at closure.
- Product intent and the theme's specs live in the Composure repository (`docs/dev/specs/`); link to them rather than copying.
- Agent instructions: `AGENTS.md` and `.agents/facts/*.md`.
- `docs/listing.md`: the community directory listing (texts, icon, pictures) and how to retake the pictures in `docs/media/listing/`. The directory holds the only other copy, so change this file with it.
