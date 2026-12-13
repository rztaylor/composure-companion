# Changelog

Notable user-facing and release changes. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow semver.

## [Unreleased]

### Added

- Pick a note's presentation (Use default, Technical, Editorial, Portfolio) from a layout icon in the note's header, the file menu or the command palette. The current choice is ticked, the default in effect is named and several Composure classes are flagged. Only the note the menu was opened for is changed, only its Composure class in `cssclasses`, and only when you choose. A no-op, an unsupported value, unreadable properties or a failed write is reported in a notice and nothing is written. Obsidian may reformat the note's frontmatter when it writes (comments, quotes, number formats); see the README.
- Pick a note's width (Use default, Standard, Wider, Full width) from the same menu, the file menu or the command palette, independently of its presentation. Only the width class changes; several width classes are flagged and repaired only when you choose.
- Properties stay out of the way. Notes open with Properties folded, and a rule per property chooses whether it is always shown (kept on the folded line), shown if not empty, or never shown; `cssclasses` is hidden by default. Show all, on the Properties line or as a command, brings everything back. Display only: nothing is written to a note.

### Changed

- The plugin has its own repository, split from [Composure](https://github.com/rztaylor/Composure) with its history. It was renamed Composure Companion (id `composure-companion`) from the provisional Composure Presets before any release.
