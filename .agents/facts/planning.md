# Planning

- Flashheart project: Composure Companion, ticket key `CCP` (owner, 2026-12-13). Work before the split is on the Composure board (key `COM`, workstreams `companion-plugin` and `first-release`).
- One Claude environment for theme and plugin, rooted in Composure with this repository added (owner, 2026-12-20, CCP-28, Composure COM-89). The boards stay separate, to keep their history and the work apart: plugin tickets go on CCP, theme tickets on COM. How to use this board from that session is in `AGENTS.md`.
- Decision log: `docs/decisions.md`, newest first. Earlier plugin decisions are in the Composure repository's `docs/dev/decisions.md`.
- CI and machines without the board: skip board steps; the pull request description names the ticket id.
- Implementation plans: `docs/plans/<ticket-id>-<slug>.md`, written before coding when a change touches the write path (`src/ui/write.ts`), non-public Obsidian internals, release automation, or more than one of `src/core/` and `src/ui/` in a way that changes behaviour. Deleted when the ticket closes; lasting decisions move to `docs/decisions.md`.
- Product direction: the Composure repository's `docs/dev/specs/` and the README's opening; there is no separate product doc here.
- Workstreams: `first-release` (release workflow, load check after the move, submission guidelines). Tickets with visible changes need screenshots from the Composure test vault before review.
