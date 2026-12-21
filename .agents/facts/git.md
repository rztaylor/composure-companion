# Git

- Remote: `origin` at https://github.com/rztaylor/composure-companion (public). Default branch `main`. Split from `rztaylor/Composure` with `git filter-repo --subdirectory-filter plugin` (COM-39, 2026-12-13); history before that is the plugin's commits in the theme repository, with their COM ticket ids.
- Change work on a feature branch named for the ticket, for example `CCP-2-release-workflow`; open a pull request. Start the PR title with the ticket id.
- Pull requests are stacked while earlier ones are unmerged. Never merge or approve PRs; the owner does.
- `main` is protected by the ruleset "Protect main", the same as Composure's (CCP-5): a pull request with the CI check `test` passing, no force-pushes, no deletion, no bypass. Release tags are not affected.
- `gh` is approved for pushing branches and opening or updating pull requests on `rztaylor/composure-companion` (owner, 2026-12-13).
- Never commit `node_modules/`, `main.js` or source maps (build output).
