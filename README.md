# Composure Presets (prototype)

An optional Obsidian plugin for choosing a note's [Composure](../README.md) presentation (Technical, Editorial or Portfolio) without typing class names. Prototype: not released, not in the community directory, and its id (`composure-presets`) is provisional.

The theme never depends on it. Everything the plugin does, a person can do by hand in the note's Properties: it only edits the native `cssclasses` property that the theme already reads.

## What it owns

- The three Composure classes in a note's `cssclasses`: `composure-technical`, `composure-editorial`, `composure-portfolio` (exactly these spellings; class names are case-sensitive, so `Composure-Technical` is someone else's class).
- The rules for changing them (`src/core/presets.ts`):
  - Choosing a presentation replaces every Composure class with exactly one. It takes the place of the first Composure class in the list, or goes at the end if there was none. Unrelated classes keep their order, case and duplicates.
  - **Use default** removes only Composure classes. When no class is left, the `cssclasses` property is removed. An empty property with nothing to remove is left as it is.
  - Choosing the presentation the note already has, alone, is no change: nothing is written.
  - Several Composure classes are a conflict. The theme shows Portfolio, then Technical, then Editorial (CSS source order), and the plugin reports the same. It repairs a conflict only when a presentation (or Use default) is chosen.
- Writing goes through Obsidian's `FileManager.processFrontMatter` only.

## What it does not own

- The look of the presentations: that is the theme (`../src/35-presets.css`). The plugin adds no CSS.
- The vault-wide default presentation: that is the theme's optional Style Settings choice (`body.composure-default-*`). The plugin may read it to label "Use default", never sets it.
- Any other property, including the legacy `cssclass` (singular) property, which it never reads into its decisions and never removes.
- Migration or mass edits: it never changes a note the person did not explicitly choose a presentation for, and writes nothing at startup or when a note is opened.

## Values it accepts

Checked in Obsidian 1.15.1 (macOS) with notes in the test vault's `Scratch/` folder, Reading View and Live Preview:

| `cssclasses` value | What Obsidian 1.15.1 applies | What the plugin does |
| --- | --- | --- |
| absent | nothing | missing: a presentation adds the property at the end of the frontmatter |
| `cssclasses:` (empty), `""`, `[]`, only spaces | nothing | empty: a presentation writes a list; Use default leaves it alone |
| a list of strings | each item as a class; an item containing a space is skipped | list: edited in place |
| one class as text (`cssclasses: composure-technical`) | that class | scalar: read as that class; reselecting it writes nothing |
| several classes as text, space-separated (`cssclasses: composure-technical wide`) | **nothing at all** | scalar: read as those classes; any change writes them back as a list, which Obsidian then applies |
| text with a comma (`a, b` or `a,b`) | `a,b` as one literal class; `a, b` nothing | refused as ambiguous |
| a number, true/false, a map, a list holding a non-text item | nothing | refused with a notice; the note is not changed |
| legacy `cssclass` (singular) | nothing (ignored by 1.15.1) | ignored and kept |

A refused value is never overwritten: fix it in Properties or the source, then choose again.

## Layout

- `src/core/`: pure logic, no Obsidian imports, tested with `node --test` in `test/`.
  - `presets.ts`: the owned classes, priority, parsing a `cssclasses` value, describing a note's state, planning a change and applying it to a frontmatter object.
- `src/main.ts`: the Obsidian plugin class; thin wiring only.
- `scripts/install-to-vault.mjs`: copies the build into the repository's test vault.

Depends on: the `obsidian` API (types only, at build time). Nothing in the theme build depends on this folder, and this folder does not read the theme's files.

## Build, test, install for testing

Requires Node 24 (as CI) or Node 22.18 or later: the tests run the TypeScript directly with `node --test`.

```bash
cd plugin
npm ci            # dev dependencies only: obsidian (types), typescript, esbuild, @types/node
npm test          # unit tests of src/core
npm run build     # type-check, then bundle main.js
npm run vault     # build, then copy main.js and manifest.json into composure-test-vault/.obsidian/plugins/composure-presets/
```

Then enable **Composure Presets** under Settings → Community plugins in the test vault. `main.js` is build output and is not committed.

## Relationship to the theme

- Versioned and released separately from the theme (its own `manifest.json`, `versions.json` and version number, starting at 0.1.0).
- `minAppVersion` is `1.4.4`, the version that introduced `FileManager.processFrontMatter`, the newest API the plugin relies on. Developed and tested against 1.15.1 only; earlier versions are untested.
- Whether it moves to its own repository for the community directory is an open decision.
