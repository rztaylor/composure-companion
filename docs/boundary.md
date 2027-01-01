# Boundary

What Composure Companion owns, what it leaves to the theme and to Obsidian, and how its code is laid out. For contributors and for anyone deciding where a change belongs. What the plugin does for a person is in the [README](../README.md) and the [user guide](user/Guide.md); how to build and test it is in [CONTRIBUTING.md](../CONTRIBUTING.md).

The theme never depends on the plugin. Everything the plugin writes, a person can do by hand: it edits the native `cssclasses` property that the theme already reads, and, only for a block you choose an option for, one word the theme reads in that block's Markdown (`bare`, `boxed`, `feature`, `hero`), or a new block you ask it to insert. Its Properties display only changes what is shown and writes nothing. Its theme settings put classes and variables on `body`, as the theme expects, and write nothing to notes.

## What it owns

- Three families of Composure classes in a note's `cssclasses`, at most one of each in effect: the note style (`composure-everyday`, `composure-technical`, `composure-editorial`, `composure-portfolio`; none is the vault's default note style), the width (`composure-standard`, `composure-wide`, `composure-full`) and the Properties layout (`composure-properties-list`, `composure-properties-strip`; Default is neither). Exactly these spellings; class names are case-sensitive, so a menu choice leaves `Composure-Technical` alone; only the class check, on your say, corrects it. Choosing in one family treats the other families' classes as unrelated classes and never changes them.
- Nine on/off classes that combine freely: `composure-table-numbers`, `composure-table-striped`, `composure-table-grid`, `composure-table-tabular`, `composure-table-small`, `composure-table-nowrap`, `composure-table-center`, `composure-table-wide` and `composure-embed-seamless`, with the off classes `composure-table-left` and `composure-table-contained`. Done in the panel adds a class turned on once, at the end, and removes every copy of a class turned off; every other class keeps its place, case and duplicates (`src/core/toggles.ts`).
- Two opt-out classes, `composure-table-plain` and `composure-embed-framed`, which leave the vault's choices for the note's style out of one note. The panel adds one when a look the vault switches on is switched off, and the note then names the looks it keeps; it takes the opt-out and those classes away when all the vault's looks are on again.
- The rules for changing the note style, width and Properties layout (`src/core/presets.ts`):
  - Choosing a note style, width or layout that has a class replaces every class of that family with exactly one. It takes the place of the first class of the family in the list, or goes at the end if there was none. Unrelated classes keep their order, case and duplicates.
  - **Default** (the Properties layout) and the commands "Use the default note style" and "Use the note style's default width" remove only that family's classes. When no class is left, the `cssclasses` property is removed. An empty property with nothing to remove is left as it is. **Everyday** does the same while it is the vault's default, and leaves a note that already names it alone; under another default it is a class like the others.
  - Choosing what the note already has, alone, is no change: nothing is written.
  - Several classes of one family are a conflict. The theme shows Portfolio, then Technical, then Editorial, then Everyday; Full width, then Wider, then Standard (CSS source order); and Strip over List. The plugin reports the same. It repairs a conflict only when a choice in that family is made.
- Which names are misspelt Composure classes, and their repair (`src/core/check.ts`). One slip is allowed in a name (a letter added, missing, wrong or swapped), two when the class's last word has eight letters or more, and a few names taken from the menus' labels are known (`composure-full-width`). Case, underscores and stray spaces do not count as slips.
- Four option words in a note's text, for one block at a time: `bare`, `boxed` and `feature` among the space-separated words after the pipe of a callout header (matched without regard to case, as the theme does), and `hero` as an image embed's alt text (`src/core/blocks.ts`).
- The Markdown of the four blocks it inserts (`src/core/insert.ts`): `> [!quote|feature]`, a quotation ending in a one-item list, `> [!note|bare]`, and `<figure>` with `<img>` and `<figcaption>`.
- The Composure theme settings on `body` (`src/core/themeSettings.ts`, `src/ui/themeBody.ts`): the classes and `--composure-user-*` variables named in the theme's settings contract, only for settings changed from their default, only while Composure is the active theme, and in every window (pop-out notes and the Settings window included). It changes only the names it added itself and removes them all when the plugin unloads or another theme is chosen. Values are stored in the plugin's `data.json` under `theme`, by setting id, and only when not the default. Values saved for settings the theme removed, and a Default note style stored by an earlier build, are ignored and dropped at the next save (theme COM-113).
- The Properties display (`src/core/properties.ts`, `src/ui/properties.ts`): a stylesheet generated from the visibility rules, which each window with a note adopts (`document.adoptedStyleSheets`), a body class for Show all, one small button per Properties block, and Obsidian's own fold. Disabling the plugin removes all of them; the rules are kept in the plugin's `data.json`. A `*` pattern that CSS cannot match exactly is refused when it is added.
- Writing: properties go through Obsidian's `FileManager.processFrontMatter` only (`src/ui/write.ts`); the block options and insertions go through the editor as one transaction (`src/ui/blocks.ts`). Nothing else writes.

## What it does not own

- The look of the note styles, table styles, seamless embeds and the Properties strip: that is the theme ([`src/35-presets.css`](https://github.com/rztaylor/Composure/blob/main/src/35-presets.css) in the Composure repository). The plugin's only CSS is `styles.css` (its own controls: the block and Show all buttons, the panel's placement, the settings page's headings) and the rules for which Properties rows are shown; the folded line's count and hairline are the theme's.
- What each theme setting looks like, its names and its defaults: the theme's settings contract (`settings-contract.json` in the theme repository) and CSS. The plugin applies the contract and never fetches it; a new contract reaches the plugin only in a new plugin version.
- Any other property. The one exception is the legacy `cssclass` (singular): the class check moves or removes Composure classes in it when you apply that fix, and deletes the property only if that leaves it empty. Nothing else reads or changes it.
- Migration or mass edits: it never changes a note the person did not explicitly choose a note style, width or Properties layout for, and writes nothing at startup or when a note is opened.

## How the safety rules are kept

What a person is promised is in the user guide ("What is written, and when"). How the code keeps it:

- **The captured file.** The file is captured when the menu opens or the command runs; a renamed or moved note is followed because Obsidian keeps the same file object.
- **Fresh data.** The change is planned from the frontmatter Obsidian reads at the moment of writing, inside `processFrontMatter`.
- **No write when nothing changes.** `processFrontMatter` rewrites the file even when nothing is changed, so for a no-op or a refused value the plugin aborts the write from inside it: the file and its modification time stay untouched.
- **Errors.** Unsupported values, unreadable YAML (Obsidian throws `YAMLParseError`), a file that cannot be written and any other error become a notice ending "The note was not changed."
- **Clean unload.** Actions, menu entries, commands and listeners are registered through the plugin and removed when it is disabled; re-enabling adds exactly one of each button per Markdown view (checked over three disable/enable cycles, new tabs and splits, and lazily loaded tabs after a restart). No polling and no network.
- **One wrapped method.** `MarkdownView.setViewData` (public API) is wrapped so Properties are folded straight after Obsidian loads a note, when it restores the note's saved fold; the wrapper calls Obsidian's method first, unchanged, and is removed when the plugin is disabled.
- **Non-public API, guarded.** Folding uses the Properties editor's `setCollapse`, which is not public API: every use is guarded, and if a future Obsidian removes it, notes simply open as Obsidian leaves them. The block buttons sit in Obsidian's hover bar on a drawn block (`div.embed-actions`), also not public API; where it is missing the plugin makes one with the same classes. The file menu's choices are listed flat because `MenuItem.setSubmenu` is not in the typings.

## Layout

- `src/core/`: pure logic, no Obsidian imports, tested with `node --test` in `test/`.
  - `presets.ts`: the three families (note style, width and Properties layout; the style family is `PRESENTATION` in code, with one form for each default note style, and a family's bare choice, such as Everyday where it is the default, removes the family's classes) with their classes, labels and priority, parsing a `cssclasses` value, describing a note's state, planning a change and applying it to a frontmatter object.
  - `menu.ts`: what each menu shows (the choice in effect ticked, conflict and unsupported-value lines), the buttons' tooltips, each note style's default width, and the notice texts.
  - `check.ts`: finding misspelt, conflicting and legacy Composure classes, the text of each problem and fix, and planning the chosen fixes as one write.
  - `titleQuestion.ts`: the first-use question's answers, the Page title value each one sets, and whether to ask.
  - `bulk.ts`: the counts and texts for choosing for several notes at once.
  - `toggles.ts`: the table style and seamless embed classes, their labels and descriptions, what the vault's settings switch on for each note style, and planning a change to them.
  - `noteOptions.ts`: what the Note options panel saves, the Properties layout and the toggles in one write, the order of its switches, and the preview of the layouts.
  - `properties.ts`: the Properties display settings, their defaults and normalisation, and the stylesheet generated from them.
  - `themeSettings.ts`: the theme's settings contract (`settings-contract.json`, a copy of the theme's file; where it was copied from is in `settings-contract.pin.json`), checked when the plugin loads, the stored values and their normalisation, the classes and variables for them in light or dark mode, and the changes from what was applied before.
  - `blocks.ts`: finding the callout or image embed under the cursor in a note's text, its options and their state, planning the one edit that turns an option on or off, and listing the callouts and images drawn from some lines, in drawing order.
  - `insert.ts`: the Markdown of each block that can be inserted, where it can go, and planning the one edit and the cursor after it.
- `src/ui/`: thin Obsidian wiring, not unit-tested (checked in the app).
  - `write.ts`: the only place that writes properties: `processFrontMatter` for the captured file, aborting no-ops and refusals, mapping errors to notices.
  - `blockButtons.ts`: the swatch-book button on callouts and images in Live Preview (a CodeMirror view plugin), placed in Obsidian's hover bar on the block and opening the block's options.
  - `blocks.ts`: the only place that writes note text: the block options in the editor menu, an image's menu in Live Preview and the "Style this block…" picker, and the insertions, each applied as one editor transaction.
  - `insert.ts`: offers the insertions: the editor menu's group, what each command does, and the image picker.
  - `menu.ts`: fills an Obsidian `Menu` from the core menu state.
  - `bulk.ts`: the confirmation and sequential writes for several selected notes (`files-menu`). Its "What it writes" link goes to the README's "What Obsidian's serializer may change" heading: keep that heading.
  - `check.ts`: the class check: its panel, its notices and its lines in the menus.
  - `titleQuestion.ts`: the first-use question's dialog.
  - `panel.ts`: the Note options panel: the Properties layout, table styles and seamless embeds (a `Modal` docked at the side with no backdrop; a bottom sheet on phones).
  - `preview.ts`: shows the panel's classes on the note's own view without writing, and restores it exactly.
  - `viewActions.ts`: the Style, Width and Note options buttons on each Markdown view (`ItemView.addAction`), added on layout ready, layout changes and leaf changes, their tooltips kept current, removed on unload.
  - `env.ts`: the default width a note follows, from its `cssclasses`.
  - `properties.ts`: applies the Properties display: the stylesheet, Show all, the button on each Properties heading and folding when a note opens.
  - `themeBody.ts`: whether Composure is the active theme, and putting the theme settings on `body` in each window, taking them off again.
  - `settings.ts`: the settings tab: the theme's settings from the contract, in groups that fold (owner, CCP-35), with the plugin's Properties folding and rules after the first.
- `src/main.ts`: the plugin class: switching on and off with the active theme, the first-use question, commands, the file-menu event, the header buttons and their menus, the settings and the Properties display.
- `styles.css`: the look of the plugin's own controls; Obsidian loads and unloads it with the plugin.
- `scripts/obsidian-lint.mjs`: runs Obsidian's lint rules for plugins (`npm run lint`).
- `scripts/install-to-vault.mjs`: copies the build into the Composure test vault.
- `scripts/capture-listing.mjs`, `scripts/render-listing.mjs`: take and compose the pictures in `docs/media/` (see `docs/media/README.md`).

Depends on: the `obsidian` API and CodeMirror's `@codemirror/view` (types only at build time; both are supplied by Obsidian at run time and are not bundled). The theme does not depend on this plugin. The plugin reads none of the theme's files at run time: its copy of the settings contract is bundled into `main.js`, and `test/contract-pin.test.ts` checks the copy against the theme at the pinned commit.

## Relationship to the theme

- Versioned and released separately from the theme (its own `manifest.json`, `versions.json` and version number). The first release is 1.0.0. The plugin and the theme are released independently: neither waits for the other.
- `minAppVersion` is `1.4.4`, the version that introduced `FileManager.processFrontMatter`. Obsidian's lint rules find one newer API, the file explorer's menu for several notes (1.4.10), which is used only where Obsidian has it. Developed against 1.15.1 and tested on 1.15.1 and 1.16.2 only; earlier versions are untested (COM-35 set the minimums from research).
- It has its own repository, split from the Composure repository with its history (COM-39), because Obsidian's directory reads a plugin's `manifest.json` from the root of its repository.
- The released `main.js` bundles no third-party code: `obsidian` is provided by the app, and the icons are Obsidian's own, named in code rather than shipped.
