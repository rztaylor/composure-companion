# Composure Companion

An optional Obsidian plugin for choosing a note's [Composure](https://github.com/rztaylor/Composure) note style (Everyday, Technical, Editorial or Portfolio), width (Standard, Wider or Full width) and Properties layout (list or strip) without typing class names, for changing the theme's settings on its own settings page, and for keeping a note's Properties out of the way. It needs the Composure theme and is tested on macOS.

**Install:** open **Settings → Community plugins → Browse**, search for **Composure Companion**, then select **Install** and **Enable**. Or start from [its page in the directory](https://community.obsidian.md/plugins/composure-companion). To add it by hand, download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/rztaylor/composure-companion/releases/latest) into a folder named `composure-companion` inside your vault's `.obsidian/plugins/` folder, then turn it on under **Settings → Community plugins**.

The theme never depends on it. Everything the plugin writes, a person can do by hand: it edits the native `cssclasses` property that the theme already reads, and, only for a block you choose an option for, one word the theme reads in that block's Markdown (`bare`, `boxed`, `feature`, `hero`), or a new block you ask it to insert. Its Properties display only changes what is shown and writes nothing. Its theme settings put classes and variables on `body`, as the theme expects, and write nothing to notes.

## First use

The first time the plugin loads with Composure as the active theme, it asks one question: do your notes take their title from the file name, or from a heading you write? The answer sets the theme's Page title: **Title** (the file name shown large) or **Quiet** (a small label, so your heading leads). Closing the question without answering keeps the theme's default, Title. It is asked once, and not at all if Page title has already been changed; change it later under Settings → Composure Companion → Essentials → Page title. No note and no Obsidian option is changed.

**With another theme active the plugin does nothing.** It says so in a notice when it loads, and adds no buttons, menu items, commands or Properties display; only its settings page stays. Choosing Composure switches it on at once, and choosing another theme switches it off again. The question is asked only when the plugin loads, so not while you try themes out.

## What it does

- **Two buttons in every Markdown note's header**, Style (swatch-book icon, Composure's own) and Width (arrows icon), each a keyboard-focusable button with its own menu. **Style**: Everyday, Technical, Editorial, Portfolio; then, under a Properties label, Vault setting, List, Strip; then Tables and embeds…. **Width**: Standard, Wider, Full width. Style, width and Properties layout are set independently.
  - **Everyday** is the note style of a note with no style class, so choosing it removes `composure-technical`, `composure-editorial` or `composure-portfolio` from `cssclasses` (and the property itself if nothing is left). A note without a style class shows Everyday ticked.
  - **Properties**: List (`composure-properties-list`) or Strip (`composure-properties-strip`) lays out this note's Properties that way whatever the theme's Properties display setting says; Vault setting removes both classes, so the note follows that setting. A note has at most one of the two.
  - The width menu ticks the width in effect: the note's own width class, or for a note without one the default width of its note style: Technical notes open Wider and the others Standard (Standard is narrower in Editorial and Portfolio than in Everyday and Technical; the theme sets each measure). The width menu has no item for the default; the command "Use the note style's default width" removes the width class.
  - Choosing a width writes that class, even when it equals the style's default, so the note keeps it if the default changes later. Choosing what the note already has writes nothing.
  - Each button's tooltip names what is in effect, with "(default)" when the width comes from the note style's default: "Style: Everyday", "Style: Technical", "Width: Standard (default)".
  - A conflict is shown as a greyed line at the top of that menu, for example "Several style classes: Portfolio is in effect", "Several width classes: Full width is in effect" or "Several Properties layout classes: Strip is in effect"; it is repaired only when you choose.
  - A class that does nothing, such as `composure-wider`, is shown as a greyed line too, with **Check this note's classes…** under it (see below). The file menu shows both as well.
- **Tables and embeds…**, the last item of the Style menu (or the command "Choose table styles and embeds…"), opens a small panel at the side of the note with a switch for each of the theme's table styles (row numbers, stripes, gridlines, aligned figures, small text, no wrapping, centred) and for seamless embeds. The note itself is the preview: a switch changes the note on screen at once, and nothing is written. **Done** saves every change to `cssclasses` in one write (nothing, if nothing changed). **Cancel**, Esc, a click outside the panel or moving to another note or tab puts the note back as it was and writes nothing.
- **Check this note's Composure classes** (a command) finds Composure classes that do nothing or conflict, and lists each with its fix and a switch. Nothing is written until **Apply**, which makes the fixes switched on in one write; Cancel or Esc writes nothing. When there is nothing to fix it says so. It finds:
  - a class in the wrong case (`Composure-Technical`; class names are case-sensitive) or not quite spelt as the theme's (`composure-wider`, `composure-tables-striped`, `composure-table-centre`), and changes it to the right one where it stands;
  - several classes of one family, and keeps the one in effect;
  - a Composure class in the old `cssclass` property, which Obsidian ignores, and moves it to `cssclasses`. Other classes there stay where they are;
  - several classes written as one text value, which Obsidian ignores, and writes them as a list.

  A fix never changes which class is in effect: when the note already has a style, a misspelt second style is removed, not corrected. A class that is not close to exactly one Composure class (`composure-mine`) is taken as yours and never listed. A list item holding several classes with spaces between them is not found.
- **The file menu** (right-click a note in the file explorer, or the note's More options menu) has the note style and width choices in a group at the end, under "Style" and "Width" labels. The Properties layout is in the Style button's menu and the commands only.
- **Several notes at once.** Select notes in the file explorer and right-click: the menu has the same Style and Width choices (Everyday included, which removes the style class). A confirmation counts what will happen ("Set 12 notes to Technical? 3 already are.") and nothing is written until you confirm. Each note is changed exactly as a single-note choice would change it; notes already set and notes whose `cssclasses` can't be changed are left alone, and folders and other files are skipped. A closing notice counts the notes changed, already set, refused, failed and skipped.
- **Block options**, typed into the note's text for the block under the cursor: **Bare callout** and **Boxed callout** for a callout (`> [!tip|bare]`, `> [!tip|boxed]`; choosing one removes the other), **Featured quote** for a quote callout (`> [!quote|feature]`) and **Hero image** for an image embed (`![[harbour.jpg|hero]]`, `![hero](harbour.jpg)`). In Live Preview a swatch-book button appears on each top-level callout and image while the pointer is over it (always on phones), next to Obsidian's own buttons; it opens the block's options. They are also in the editor's right-click menu with the cursor in the block, in the menu of an image drawn in Live Preview, and in the command "Style this block…". Each is ticked when it is on; choosing it turns it on or off. Reading View has no buttons: it is for reading.
  - Only that word is added or removed: other option words, the fold sign (`-` or `+`), the title and the body stay as they are, and turning an option on and off again gives back exactly the original text. In nested callouts the innermost one around the cursor changes. Featured quote is only for a callout that is not inside another: on a nested quote callout it is greyed with the reason (one already featured can still be turned off). A callout inside another has no button; use the right-click menu or the command.
  - Each change is one undo step. Choosing the state the block already has writes nothing.
  - A hero fills the width, so choosing Hero replaces an image's size (`![[harbour.jpg|300]]` becomes `![[harbour.jpg|hero]]`; Undo brings the size back). Alt text is your own words, so an image with alt text is not offered Hero: the item is greyed with the reason ("remove the alt text first"). Turning Hero off removes only the word `hero`.
- **Inserting a block**: a **featured quote**, a **credited quotation** (a quotation ending in its source), a **bare callout** or a **captioned image**, from the commands "Insert featured quote", "Insert credited quotation", "Insert bare callout" and "Insert captioned image…", or under Insert Composure block in the editor's right-click menu. The Markdown is what the theme's guide shows, and the cursor is left where the text goes.
  - With text selected, the quote, quotation or callout goes around it, and the placeholder Source is selected for you to type over. A selection that already ends in its source keeps it, and a selected plain quotation is changed instead of being quoted twice.
  - Without a selection the block goes at the cursor, set apart by blank lines. In the middle of a paragraph it splits the paragraph there; in a heading or a list item it goes after that line.
  - A captioned image asks for an image in the vault, the most recently changed first, and writes `<figure>` markup with the image's path from the top of the vault. It goes after a selection, never around it. The image's `alt` is empty: describe the picture there for people who cannot see it.
  - Not offered inside properties, fenced code, a table, a quotation or a callout, where it would break what is there. A selection may hold a whole one.
  - Each insertion is one undo step.
- **Commands** for the command palette, useful on phones: "Style this block…" (in a callout or on an image), the four Insert commands above, "Set note style: Everyday", "Set note style: Technical", "Set note style: Editorial", "Set note style: Portfolio", "Set width: Standard", "Set width: Wider", "Set width: Full width", "Use the note style's default width", "Set Properties layout: Vault setting", "Set Properties layout: List", "Set Properties layout: Strip" "Choose note style and width…" (opens both groups in one menu), "Choose table styles and embeds…" and "Check this note's Composure classes". "Set note style: Everyday" removes the style class, "Use the note style's default width" the width class and "Set Properties layout: Vault setting" the Properties class. They are offered only while a Markdown note is active. No hotkeys are set; assign your own in Settings → Hotkeys.
- After a choice a short notice says what happened: "Style: Technical", "Width: Wider", "Properties: Strip", "Style already Technical; nothing changed", or why nothing was written.

## Theme settings

Settings → Composure Companion holds every Composure theme setting and the plugin's own, in five groups (owner, CCP-35):

- **Essentials**, open when the page opens: Page title, Properties display (List or Strip), Light palette, Dark palette.
- **Properties**, the plugin's own: Folded on open, Default visibility, Visibility rules (see Properties display, below).
- **Page elements**: Monochrome callouts, Seamless embedded notes, Diagram alignment.
- **Fonts and text**: Sans-serif, Serif, Text width, Line spacing.
- **Colours**: Light and Dark background contrast, Link colour.

Every group but Essentials starts folded. Click its heading, or press Enter or Space on it, to unfold it; folded, it lists what it holds and names any setting changed in it. Each menu marks its default, and a changed setting has a button that restores the default. Obsidian's settings search does not list these settings: it reads only settings pages declared through Obsidian 1.13's API, and the plugin supports Obsidian 1.4.4.

No setting changes a note style's own width, headings, callout layout or table alignment (theme COM-113): a note chooses its width with the Width menu. Values saved for the settings the theme removed are ignored and dropped at the next save. The settings replace the theme's Style Settings options. The theme has no default note style setting: a note without a style class is Everyday. A Default note style stored by an earlier build is ignored and dropped at the next save, so it no longer puts a class on `body`.

- A change applies at once and is saved with the plugin's settings. Nothing is written to notes.
- A setting at its default adds nothing to the page, so an untouched install looks exactly like the theme alone.
- The settings apply only while Composure is the active theme. Choosing another theme, or turning the plugin off, removes every class and variable the plugin added.
- Link colour has a light and a dark colour; the one for the current mode is used. The reset button restores both defaults.
- The page lists exactly the settings in the theme's settings contract (`settings-contract.json` in the theme repository), which the plugin carries a copy of; see "Relationship to the theme".

## Properties display

Settings → Composure Companion → **Properties** (the theme's own Properties display setting, List or Strip, is under **Essentials**). Display only: a hidden property stays in the note, in Source mode and in Obsidian's own Properties panel, and nothing is written to a note.

- **Folded on open** (on by default). Each note opens with Properties folded, in Reading View and Live Preview. Unfolding is never undone while the note stays open; opening another note in that tab folds again. The plugin folds without saving, so Obsidian's remembered fold for the note is untouched (but see Known limits).
- **Visibility rules**: a list of rules, each Always shown, Shown if not empty or Never shown, plus a rule for every property no rule matches (**Default visibility**, Shown if not empty by default). The default list has `cssclasses` as Never shown. Names match without regard to case, as Obsidian treats them.
  - `*` in a name stands for any characters: `Wibble *` matches Wibble size, Wibble colour and Wibble date; `* date` matches every name ending in " date"; `*draft*` every name containing "draft". Use `*` once (at the start, in the middle or at the end) or at both ends; other patterns cannot be matched exactly by CSS and are refused when you add them.
  - The first rule that matches a property decides it. Put a specific rule above a broader one, with **Move up** and **Move down**: `Wibble date: Always shown` above `Wibble *: Never shown` keeps the date in sight and hides the rest. A new rule goes at the end; adding a name that is already listed changes its rule where it stands.
  - **Never shown**: hidden, open or folded.
  - **Shown if not empty**: hidden while it has no value (empty text, list, tags, number, date or an unset checkbox), except while you are editing it.
  - **Always shown**: kept on the folded line, under the Properties heading, so a status or date stays in sight while the rest is folded.
- **Show all** at the end of the Properties heading line (and the command "Show or hide hidden properties") shows every property in every note until you switch it back ("Hide again"). It is not saved: Obsidian starts with the rules on.

The rules and folding work the same in the theme's Strip layout: the folded line keeps the Always shown properties, which flow as a strip, and Show all brings back hidden properties in the strip, except `cssclasses`, which the theme always leaves out of the strip. `cssclasses` is visible in the List layout (with Show all, or a rule other than Never shown) and in Source mode, and the plugin's menus change it.

How it works: a stylesheet generated from the rules, which each window with a note adopts (`document.adoptedStyleSheets`), a body class for Show all, one small button per Properties block, and Obsidian's own fold. Disabling the plugin removes all of them; the rules are kept in the plugin's `data.json`.

## Safety

- **Only on an explicit choice.** Nothing is written when the plugin loads, when Obsidian starts or when a note is opened (checked by comparing every note's modification time across a reload and opening notes).
- **The note the menu was opened for.** The file is captured when the menu opens (or the command runs); switching to another note before picking writes to the original note only. A renamed or moved note is followed (Obsidian keeps the same file object); a deleted note is never recreated: the notice says it is gone and nothing is written.
- **Note text only at the cursor.** The block options and the Insert commands are the only places the plugin changes a note's text rather than its properties. Each is a single edit through the editor (one undo step), planned from the text at that moment, and only when you choose it. A block option touches only the callout header's brackets or the image's alt text. An insertion adds its block and the blank lines around it, replaces only the spaces where it splits a line, and quotes the selected text without changing its words.
- **Several notes only after a confirmation.** Choosing for a selection of notes asks first, with counts, and then writes each note separately through the same path; one failing note does not stop the others, and the closing notice counts it.
- **Fresh data.** The change is planned from the frontmatter Obsidian reads at the moment of writing, inside `processFrontMatter`, so classes added meanwhile by another pane, sync or an external editor are kept.
- **Nothing under another theme.** While Composure is not the active theme, no menu item or command that writes is offered.
- **No write when nothing changes.** `processFrontMatter` rewrites the file even when nothing is changed, so for a no-op or a refused value the plugin aborts the write from inside it: the file and its modification time stay untouched.
- **Failures are reported, never hidden.** Unsupported values, unreadable YAML (Obsidian throws `YAMLParseError`), a file that cannot be written (for example read-only) and any other error show a notice ending "The note was not changed." There is no success notice unless the write completed.
- **Clean unload.** Actions, menu entries, commands and listeners are registered through the plugin and removed when it is disabled; re-enabling adds exactly one Style and one Width button per Markdown view (checked over three disable/enable cycles, new tabs and splits, and lazily loaded tabs after a restart). No polling and no network. One Obsidian method is wrapped: `MarkdownView.setViewData` (public API), so Properties are folded straight after Obsidian loads a note, when it restores the note's saved fold; the wrapper calls Obsidian's method first, unchanged, and is removed when the plugin is disabled. Folding uses the Properties editor's `setCollapse`, which is not public API: every use is guarded, and if a future Obsidian removes either, notes simply open as Obsidian leaves them.

## What Obsidian's serializer may change

For properties the plugin changes only `cssclasses`, but Obsidian writes the whole frontmatter back through its own YAML serializer (the same one its Properties editor uses). Observed in 1.15.1 on the first write to a note:

- Comments in the frontmatter are removed (`# reviewed weekly`, trailing `# comment`).
- Quotes that YAML does not need are dropped (`"Release runbook"` → `Release runbook`, `"yes"` → `yes`, `'single quoted'` → `single quoted`). `yes` stays a string for Obsidian (YAML 1.2), but older YAML 1.1 tools read it as true.
- Flow lists become block lists (`[a, b]` → one `- item` per line).
- Numbers are rewritten in their plain form: `1.0` → `1`, `0x1F` → `31`, `007` → `7`.
- `null` becomes an empty value; a folded block (`>`) becomes a single line (same text).
- Key order, dates and date-times, long lines, literal blocks (`|`) and non-Latin text were kept.
- When a removal (Everyday, the default width, Vault setting) removes the last property, Obsidian removes the whole (now empty) frontmatter block.

Notes the plugin does not write are not touched. If a note's frontmatter formatting matters, edit `cssclasses` by hand instead.

## What it owns

- Three families of Composure classes in a note's `cssclasses`, at most one of each in effect: the note style (`composure-technical`, `composure-editorial`, `composure-portfolio`; Everyday is none of them), the width (`composure-standard`, `composure-wide`, `composure-full`) and the Properties layout (`composure-properties-list`, `composure-properties-strip`; Vault setting is neither). Exactly these spellings; class names are case-sensitive, so a menu choice leaves `Composure-Technical` alone; only the class check, on your say, corrects it. Choosing in one family treats the other families' classes as unrelated classes and never changes them.
- Eight on/off classes that combine freely: `composure-table-numbers`, `composure-table-striped`, `composure-table-grid`, `composure-table-tabular`, `composure-table-small`, `composure-table-nowrap`, `composure-table-center` and `composure-embed-seamless`. Done in the panel adds a class turned on once, at the end, and removes every copy of a class turned off; every other class keeps its place, case and duplicates (`src/core/toggles.ts`).
- The rules for changing the note style, width and Properties layout (`src/core/presets.ts`):
  - Choosing a note style, width or layout that has a class replaces every class of that family with exactly one. It takes the place of the first class of the family in the list, or goes at the end if there was none. Unrelated classes keep their order, case and duplicates.
  - **Everyday**, **Vault setting** and the command "Use the note style's default width" remove only that family's classes. When no class is left, the `cssclasses` property is removed. An empty property with nothing to remove is left as it is.
  - Choosing what the note already has, alone, is no change: nothing is written.
  - Several classes of one family are a conflict. The theme shows Portfolio, then Technical, then Editorial; Full width, then Wider, then Standard (CSS source order); and Strip over List. The plugin reports the same. It repairs a conflict only when a choice in that family is made.
- Which names are misspelt Composure classes, and their repair (`src/core/check.ts`). One slip is allowed in a name (a letter added, missing, wrong or swapped), two when the class's last word has eight letters or more, and a few names taken from the menus' labels are known (`composure-full-width`). Case, underscores and stray spaces do not count as slips.
- Four option words in a note's text, for one block at a time: `bare`, `boxed` and `feature` among the space-separated words after the pipe of a callout header (matched without regard to case, as the theme does), and `hero` as an image embed's alt text (`src/core/blocks.ts`).
- The Markdown of the four blocks it inserts (`src/core/insert.ts`): `> [!quote|feature]`, a quotation ending in a one-item list, `> [!note|bare]`, and `<figure>` with `<img>` and `<figcaption>`.
- The Composure theme settings on `body` (`src/core/themeSettings.ts`, `src/ui/themeBody.ts`): the classes and `--composure-user-*` variables named in the theme's settings contract, only for settings changed from their default, only while Composure is the active theme, and in every window (pop-out notes and the Settings window included). It changes only the names it added itself and removes them all when the plugin unloads or another theme is chosen. Values are stored in the plugin's `data.json` under `theme`, by setting id, and only when not the default.
- Writing: properties go through Obsidian's `FileManager.processFrontMatter` only (`src/ui/write.ts`); the block options and insertions go through the editor as one transaction (`src/ui/blocks.ts`). Nothing else writes.

## What it does not own

- The look of the note styles, table styles, seamless embeds and the Properties strip: that is the theme ([`src/35-presets.css`](https://github.com/rztaylor/Composure/blob/main/src/35-presets.css) in the Composure repository). The plugin's only CSS is `styles.css` (its own controls: the block and Show all buttons, the panel's placement, the settings page's headings) and the rules for which Properties rows are shown; the folded line's count and hairline are the theme's.
- What each theme setting looks like, its names and its defaults: the theme's settings contract and CSS. The plugin applies the contract and never fetches it; a new contract reaches the plugin only in a new plugin version.
- Any other property. The one exception is the legacy `cssclass` (singular): the class check moves or removes Composure classes in it when you apply that fix, and deletes the property only if that leaves it empty. Nothing else reads or changes it.
- Migration or mass edits: it never changes a note the person did not explicitly choose a note style, width or Properties layout for, and writes nothing at startup or when a note is opened.

## Values it accepts

Checked in Obsidian 1.15.1 (macOS) with notes in the test vault's `Scratch/` folder, Reading View and Live Preview:

| `cssclasses` value | What Obsidian 1.15.1 applies | What the plugin does |
| --- | --- | --- |
| absent | nothing | missing: a choice adds the property at the end of the frontmatter |
| `cssclasses:` (empty), `""`, `[]`, only spaces | nothing | empty: a choice writes a list; a removal (Everyday, the default width, Vault setting) leaves it alone |
| a list of strings | each item as a class; an item containing a space is skipped | list: edited in place |
| one class as text (`cssclasses: composure-technical`) | that class | scalar: read as that class; reselecting it writes nothing |
| several classes as text, space-separated (`cssclasses: composure-technical wide`) | **nothing at all** | scalar: read as those classes; any change writes them back as a list, which Obsidian then applies |
| text with a comma (`a, b` or `a,b`) | `a,b` as one literal class; `a, b` nothing | refused as ambiguous |
| a number, true/false, a map, a list holding a non-text item | nothing | refused with a notice; the note is not changed |
| legacy `cssclass` (singular) | nothing (ignored by 1.15.1) | ignored and kept, except by the class check |

A refused value is never overwritten: fix it in Properties or the source, then choose again.

## Layout

- `src/core/`: pure logic, no Obsidian imports, tested with `node --test` in `test/`.
  - `presets.ts`: the three families (note style, width and Properties layout; the style family is `PRESENTATION` in code, and a choice with no class, such as Everyday, removes the family's classes) with their classes, labels and priority, parsing a `cssclasses` value, describing a note's state, planning a change and applying it to a frontmatter object.
  - `menu.ts`: what each menu shows (the choice in effect ticked, conflict and unsupported-value lines), the buttons' tooltips, each note style's default width, and the notice texts.
  - `check.ts`: finding misspelt, conflicting and legacy Composure classes, the text of each problem and fix, and planning the chosen fixes as one write.
  - `titleQuestion.ts`: the first-use question's answers, the Page title value each one sets, and whether to ask.
  - `bulk.ts`: the counts and texts for choosing for several notes at once.
  - `toggles.ts`: the table style and seamless embed classes, their labels and descriptions, and planning one write for the panel.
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
  - `bulk.ts`: the confirmation and sequential writes for several selected notes (`files-menu`).
  - `check.ts`: the class check: its panel, its notices and its lines in the menus.
  - `titleQuestion.ts`: the first-use question's dialog.
  - `panel.ts`: the tables and embeds panel (a `Modal` docked at the side with no backdrop; a bottom sheet on phones).
  - `preview.ts`: shows the panel's classes on the note's own view without writing, and restores it exactly.
  - `viewActions.ts`: the Style and Width buttons on each Markdown view (`ItemView.addAction`), added on layout ready, layout changes and leaf changes, their tooltips kept current, removed on unload.
  - `env.ts`: the default width a note follows, from its `cssclasses`.
  - `properties.ts`: applies the Properties display: the stylesheet, Show all, the button on each Properties heading and folding when a note opens.
  - `themeBody.ts`: whether Composure is the active theme, and putting the theme settings on `body` in each window, taking them off again.
  - `settings.ts`: the settings tab: the theme's settings from the contract, in groups that fold, with the plugin's Properties folding and rules after the first.
- `src/main.ts`: the plugin class: switching on and off with the active theme, the first-use question, commands, the file-menu event, the header buttons and their menus, the settings and the Properties display.
- `styles.css`: the look of the plugin's own controls; Obsidian loads and unloads it with the plugin.
- `scripts/obsidian-lint.mjs`: runs Obsidian's lint rules for plugins (`npm run lint`).
- `scripts/install-to-vault.mjs`: copies the build into the Composure test vault.

Depends on: the `obsidian` API and CodeMirror's `@codemirror/view` (types only at build time; both are supplied by Obsidian at run time and are not bundled). The theme does not depend on this plugin. The plugin reads none of the theme's files at run time: its copy of the settings contract is bundled into `main.js`, and `test/contract-pin.test.ts` checks the copy against the theme at the pinned commit.

## Build, test, install for testing

Requires Node 24 (as CI) or Node 22.18 or later: the tests run the TypeScript directly with `node --test`.

```bash
npm ci            # dev dependencies only: obsidian (types), typescript, esbuild, @types/node
npm test          # unit tests of src/core
npm run build     # type-check, then bundle main.js
npm run lint      # Obsidian's lint rules for plugins, in a scratch folder (needs the network)
npm run vault     # build, then copy main.js, manifest.json and styles.css into the Composure test vault
```

`npm run vault` installs into `composure-test-vault/` of a [Composure](https://github.com/rztaylor/Composure) checkout beside this one (`../Composure`). Set `COMPOSURE_VAULT` to a vault folder to use another; use a test vault, never your own.

Then enable **Composure Companion** under Settings → Community plugins in the test vault (or in `eval`: `app.plugins.enablePluginAndSave('composure-companion')`). `main.js` is build output and is not committed. To try it in another vault, copy `main.js`, `manifest.json` and `styles.css` into `<vault>/.obsidian/plugins/composure-companion/`.

## Known limits

- Tested on macOS desktop, Obsidian 1.15.1 only; phones only in desktop mobile emulation (commands present, the header buttons and menus reachable). iOS, Android, Windows, Linux, real sync arrival and screen readers are untested.
- Menus were driven and photographed with Obsidian's own menus (`nativeMenus` off). macOS uses native menus by default; Obsidian then draws the same items (ticks, disabled lines) with the system menu, which the test tools cannot capture.
- Obsidian's file menu puts plugin groups after its own items, so "Style" comes after "Delete file". The public API has no submenus (`MenuItem.setSubmenu` is not in the typings), so the choices are listed flat.
- A captioned image is HTML, so Obsidian does not treat its path as a link: renaming or moving the image does not update it. In Live Preview the credit under a plain quotation shows as typed (`- Source`), as the theme's guide explains.
- The editor's right-click menu has the block options only in a callout or on an image, and the insertions only outside them. In Live Preview, right-clicking a callout as it is drawn opens Obsidian's own callout menu, which plugins cannot add to; use the swatch-book button on the callout, click into the callout first, or use "Style this block…". An image drawn in Live Preview has Hero in its own menu.
- The block buttons sit in Obsidian's hover bar on a drawn block (`div.embed-actions`), which is not public API; where it is missing the plugin makes one with the same classes. If a future Obsidian changes the bar, the buttons may be placed differently or missing; the menu and the command still work.
- When a note's YAML cannot be parsed, Obsidian has no frontmatter for it, so the menus tick what a note without classes has (Everyday, its default width, Vault setting); choosing anything then shows the YAML notice and writes nothing.
- Obsidian saves a note's fold itself when the note switches between Reading View and Live Preview while folded. A note folded by the plugin and then switched may therefore stay remembered as folded after the plugin is disabled; unfold it once to reset.
- The Properties visibility rules need a browser engine that lets a script add a stylesheet (`adoptedStyleSheets`). Every Obsidian desktop version the plugin supports has one; an iPhone or iPad needs iOS 16.4 or later. Without it every property is shown, and folding still works.
- Setting several notes at once from the file explorer needs Obsidian 1.4.10, which added that menu's event. The rest works from 1.4.4.
- The empty-value rules follow how Obsidian 1.15.1 draws each property type; a later Obsidian may draw them differently, and a property type added by another plugin is treated as never empty.
- If the archived Style Settings plugin is still enabled with Composure's options, it puts its own classes on `body` beside the plugin's, and the two can disagree. Turn Style Settings off for Composure; the theme no longer offers its options there.
- In the theme's Strip layout, Show all does not bring back `cssclasses`: the theme leaves it out of the strip. Use the List layout or Source mode to see it.
- When a write fails, the notice repeats the system's message as it comes (for example `EACCES: permission denied` with the file's path).

## Relationship to the theme

- Versioned and released separately from the theme (its own `manifest.json`, `versions.json` and version number). The first release is 1.0.0. The plugin and the theme are released independently: neither waits for the other.
- `minAppVersion` is `1.4.4`, the version that introduced `FileManager.processFrontMatter`. Obsidian's lint rules find one newer API, the file explorer's menu for several notes (1.4.10), which is used only where Obsidian has it. Developed and tested against 1.15.1 only; earlier versions are untested (COM-35 set the minimums from research). Folding Properties on open relies on parts of Obsidian that are not public API: the plugin checks for them first, so on a version without them notes simply open unfolded.
- It has its own repository, split from the Composure repository with its history (COM-39), because Obsidian's directory reads a plugin's `manifest.json` from the root of its repository.

## Licence

[MIT](LICENSE), copyright Robert Taylor. The released `main.js` bundles no third-party code: `obsidian` is provided by the app, and the icons are Obsidian's own, named in code rather than shipped.
