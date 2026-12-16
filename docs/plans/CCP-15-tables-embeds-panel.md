# Plan: CCP-15 tables and embeds panel

Touches the write path and both `src/core/` and `src/ui/` (`.agents/facts/planning.md`). Deleted when CCP-15 closes; lasting decisions go to `docs/decisions.md`.

## Core (`src/core/toggles.ts`, unit-tested)

- `TOGGLES`: the eight on/off classes, in the theme's order, each with a label, a one-line description from the theme's user guide and a group (Tables, Embeds).
- `toggleStateOf(raw)`: which toggles the note has, or the refusal from `parseCssClasses`.
- `planToggles(raw, wanted)`: a `Plan` as for the exclusive families. Turning a class on appends it once if absent; turning it off removes every copy of it. Classes not toggled, including duplicates and other families, keep their place, case and order. No net change is a no-op (no write, even for a scalar with several classes). A change from a scalar writes a list. Nothing left deletes the property.
- `applyPlan` is reused unchanged.

## UI

- `src/ui/write.ts` gains `writeToggles`, the same `processFrontMatter` pattern: the plan is computed from the frontmatter at write time and a no-op throws to abort, so nothing is written and the modification time stays.
- `src/ui/preview.ts`: `ViewPreview` adds or removes classes on the leaf's own `.markdown-source-view` and `.markdown-preview-view` (where Obsidian puts `cssclasses`), never nested embeds. It records each element's original state per class and restores exactly that. It reapplies after `layout-change` and a metadata change of the note, because Obsidian re-applies `cssclasses` on re-render.
- `src/ui/panel.ts`: an Obsidian `Modal` with the class `composure-companion-panel`. The plugin stylesheet makes its backdrop transparent and docks it at the right edge, so the note is not covered or dimmed at 1280px. On phones it is a bottom sheet, half the screen high at most. It has one `Setting` toggle per class, grouped under Tables and Embeds, and Done and Cancel buttons. Done writes once, then closes. Cancel, Esc, a click outside, a file opening or the active leaf changing restore the view and write nothing.
- Entry points: "Tables and embeds…" at the end of the Style menu, and the command "Choose table styles and embeds…". The file captured when the menu opened is the one written.
