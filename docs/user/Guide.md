# Composure Companion user guide

The [README](https://github.com/rztaylor/composure-companion#readme) shows what the plugin does. This guide is for when you have installed it and want the details: every menu, command and setting, the Properties rules, exactly what is written to a note and when, and the limits.

A word on terms. A **note style** is one of the theme's four looks: Everyday, Technical, Editorial or Portfolio. A **class** is a word in a note's `cssclasses` property, such as `composure-technical`; it is how a note tells the theme what it wants. A **block** is a callout, a quotation or an image.

- [Before you start](#before-you-start)
- [Style and width](#style-and-width)
- [Several notes at once](#several-notes-at-once)
- [Note options: Properties, tables and embeds](#note-options)
- [Block options](#block-options)
- [Inserting a block](#inserting-a-block)
- [Checking a note's classes](#checking-a-notes-classes)
- [Theme settings](#theme-settings)
- [Properties display](#properties-display)
- [Commands](#commands)
- [What is written, and when](#what-is-written-and-when)
- [What Obsidian's serializer may change](#what-obsidians-serializer-may-change)
- [The `cssclasses` values it accepts](#the-cssclasses-values-it-accepts)
- [Classes and option words](#classes-and-option-words)
- [Without the plugin](#without-the-plugin)
- [Known limits](#known-limits)

## Before you start

### It needs the Composure theme

The plugin works only while [Composure](https://github.com/rztaylor/Composure) is the active theme. **With another theme active it does nothing.** It says so in a notice when it loads, and adds no buttons, menu items, commands or Properties display; only its settings page stays. Choosing Composure switches it on at once, and choosing another theme switches it off again.

The theme never depends on the plugin. Everything here can be done by hand, as the [theme's guide](https://github.com/rztaylor/Composure#readme) explains.

### The first-use question

The first time the plugin loads with Composure as the active theme, it asks one question: do your notes take their title from the file name, or from a heading you write?

<img src="../media/guide/guide-title-question-light.jpg" width="560" alt="The question Where do your notes get their title?, with the answers Use the file name and Use my heading">

The answer sets the theme's Page title: **Title** (the file name shown large) or **Quiet** (a small label, so your heading leads). Closing the question without answering keeps the theme's default, Title.

- It is asked once, and not at all if Page title has already been changed. Change it later under Settings → Composure Companion → Essentials → Page title.
- No note and no Obsidian option is changed.
- It is asked only when the plugin loads, so not while you try themes out.

## Style and width

Every Markdown note has three buttons in its header: **Style** (the swatch-book icon, Composure's own), **Width** (the arrows icon) and **Note options** (the sliders icon). Style and Width each have a menu; Note options opens [a panel](#note-options) with the Properties layout, table styles and seamless embeds. All can be reached with the keyboard, and each choice is independent of the others.

<img src="../media/guide/style-menu-light.jpg" width="480" alt="The Style menu: Everyday, Technical, Editorial with a tick, Portfolio. Beside its button are Width and Note options">

### The Style menu

- **Everyday, Technical, Editorial, Portfolio.** A note with no style class has the vault's default note style, which is Everyday unless you [change it](#a-default-note-style), and shows that one ticked. While the default is Everyday, choosing Everyday removes the style class from `cssclasses` (and the property itself if nothing is left).

### The Width menu

<img src="../media/guide/width-menu-dark.jpg" width="480" alt="The Width menu on a Technical note: Standard, Wider with a tick, Full width">

- **Standard, Wider, Full width.** The menu ticks the width in effect: the note's own width class, or for a note without one the default width of its note style. Technical notes open Wider and the others Standard. (Standard is narrower in Editorial and Portfolio than in Everyday and Technical; the theme sets each measure.)
- Choosing a width writes that class, even when it equals the style's default, so the note keeps it if the default changes later.
- The menu has no item for the default. The command **Use the note style's default width** removes the width class.

### Good to know

- Choosing what the note already has writes nothing.
- The Style and Width buttons' tooltips name what is in effect, with "(default)" when the note has no class for it and follows a default: "Style: Technical", "Style: Technical (default)", "Width: Standard (default)". Everyday as the default is shown without it.
- After a choice a short notice says what happened: "Style: Technical", "Width: Wider", "Properties: Strip", "Style already Technical; nothing changed", or why nothing was written.
- **Conflicts.** Several classes of one family in a note are shown as a greyed line at the top of that menu (for the Properties layout, under it in the panel), for example "Several style classes: Portfolio is in effect", "Several width classes: Full width is in effect" or "Several Properties layout classes: Strip is in effect". The conflict is repaired only when you choose in that family. The theme shows Portfolio, then Technical, then Editorial, then Everyday; Full width, then Wider, then Standard; and Strip over List. The plugin reports the same.
- **Classes that do nothing**, such as `composure-wider`, are shown as a greyed line too, with **Check this note's classes…** under it (see [Checking a note's classes](#checking-a-notes-classes)).
- **The file menu** (right-click a note in the file list, or the note's More options menu) has the note style and width choices in a group at the end, under "Style" and "Width" labels. The Properties layout is in the Note options panel and the commands only.

### A default note style

If most of your notes are technical, say, set **Settings → Composure Companion → Essentials → Default note style** to Technical. Every note that names no style is then Technical, its width included, and nothing is written to any note. A note's own style still wins.

While the default is not Everyday:

- a note without a style class shows "Style: Technical (default)" in the button's tooltip;
- choosing **Everyday** writes `composure-everyday`, because a note without a class would follow the default;
- the command **Use the default note style** removes the style class, so the note follows the default again.

The setting needs a version of the Composure theme later than 1.0.1.

## Several notes at once

Select notes in the file list and right-click: the menu has the same Style and Width choices, Everyday included (which removes the style class, or writes `composure-everyday` under another [default](#a-default-note-style)).

<img src="../media/guide/guide-several-dark-menu.jpg" width="640" alt="Five notes selected in the file list; their right-click menu ends with Style and Width choices">

A confirmation counts what will happen, and nothing is written until you confirm.

<img src="../media/guide/guide-several-dark-confirm.jpg" width="640" alt="The confirmation: Set 4 notes to Technical? 1 already is. With Cancel and Change notes">

- Each note is changed exactly as a single-note choice would change it, one after another. One failing note does not stop the others.
- Notes already set and notes whose `cssclasses` can't be changed are left alone, and folders and other files are skipped.
- A closing notice counts the notes changed, already set, refused, failed and skipped.
- It needs Obsidian 1.4.10 or later.

## Note options

**Note options**, the sliders icon to the right of Width (or the command **Choose note options (tables, embeds, Properties)…**), opens a small panel at the side of the note: the layout of its Properties, a switch for each of the theme's table styles, and one for seamless embeds. It changes this note only; to change all your notes, follow its link to **Settings → Composure Companion**.

<img src="../media/guide/tables-light.jpg" width="640" alt="The Note options panel at the side of a note: the Properties layout, then the table switches with Row numbers and Stripes on and the note's table showing them">

### Properties layout

**Default**, **List** or **Strip**. List (`composure-properties-list`) or Strip (`composure-properties-strip`) lays out this note's Properties that way whatever the theme's Properties display setting says. Default removes both classes, so the note follows that setting, and the panel says what it is now: "Default is List." Unfold the note's Properties to see the difference.

### Tables and embeds

| Switch | What it does | Class |
| --- | --- | --- |
| Stripes | Every other row lightly shaded | `composure-table-striped` |
| Gridlines | A border around every cell | `composure-table-grid` |
| Row numbers | A row number at the start of each row | `composure-table-numbers` |
| Small text | Smaller text and tighter cells, to fit more columns | `composure-table-small` |
| No wrapping | Cells never wrap; a table too wide for the note scrolls sideways | `composure-table-nowrap` |
| Aligned figures | Figures of equal width, so columns of numbers line up | `composure-table-tabular` |
| Wide tables | A table with too many columns for the text may grow wider than it; off, it scrolls sideways | `composure-table-wide`; off: `composure-table-contained` |
| Centred | A table narrower than the text is centred, not at the left | `composure-table-center`; off: `composure-table-left` |
| Seamless embeds | Embedded notes read as part of the page, with no rule, indent or label | `composure-embed-seamless` |

- **The note itself is the preview.** A choice in the panel changes the note on screen at once, and nothing is written.
- **Done** saves every change to `cssclasses` in one write (nothing, if nothing changed).
- **Cancel**, Esc, a click outside the panel, its link to the settings or moving to another note or tab puts the note back as it was and writes nothing.
- **The switches start from what the note really has**: what its note style does by itself (Everyday, Editorial and Portfolio centre their tables, and Portfolio lets wide ones grow), your settings for that style, and the note's own classes.
- The switches combine freely, and apply to every table in the note.
- On a phone the panel is a sheet at the bottom of the screen.

### The same look in every note of a style

To give all your technical notes gridlines and stripes, say, open **Settings → Composure Companion → Tables and embeds**, choose Technical under **Note style**, and switch them on. Each note style has its own switches, which start as the style is designed: all off, except Centred in Everyday, Editorial and Portfolio, and Wide tables in Portfolio. The menu says how many you have changed for each. They apply at once to every note of that style, including notes that have it from the [default note style](#a-default-note-style), and nothing is written to any note.

<img src="../media/guide/guide-style-looks-light.jpg" width="640" alt="The Tables and embeds settings: Note style set to Technical, marked 2 changed, with Stripes and Gridlines switched on">

The panel on a note then starts from what the note really has, and says which switches are on for all notes of its style. Changing one there changes that note alone:

- A look the style does not have is added to the note's `cssclasses`, as always.
- Switching off a look the style has writes `composure-table-plain`, which leaves the vault's table looks out of this note, and the classes of the looks you keep. For seamless embeds it is `composure-embed-framed`.
- Centred and Wide tables have a class for off, so switching one off writes only that class (`composure-table-left`, `composure-table-contained`).
- Switching it on again takes those classes away.

A note with `composure-table-plain` no longer follows later changes to its style's table looks. These settings need a version of the Composure theme later than 1.0.1.

## Block options

One word in a block's own Markdown turns on one of the theme's options for that block:

| Option | For | What is written |
| --- | --- | --- |
| **Bare callout** | A callout | `> [!tip\|bare]` |
| **Boxed callout** | A callout | `> [!tip\|boxed]` |
| **Featured quote** | A quote callout | `> [!quote\|feature]` |
| **Hero image** | An image embed | `![[harbour.jpg\|hero]]` or `![hero](harbour.jpg)` |

Bare and Boxed are a pair: choosing one removes the other.

<img src="../media/guide/block-quote-light.jpg" width="480" alt="A quotation in Live Preview with the swatch-book button on it and its menu, Featured quote">

### Where to find them

- **The button on the block.** In Live Preview a swatch-book button appears on each top-level callout and image while the pointer is over it (always on phones), next to Obsidian's own buttons. It opens the block's options. On callouts it appears only on the kinds Obsidian defines (note, tip, warning, quote and the rest of its list): a callout of another kind may be another plugin's device, such as a Patchwork collage, so it is left alone. The right-click menu and the command still offer the options there.
- **The editor's right-click menu**, with the cursor in the block.
- **The menu of an image** drawn in Live Preview.
- **The command "Style this block…"**, with the cursor in a callout or on an image.

Each option is ticked when it is on; choosing it turns it on or off. Reading View has no buttons: it is for reading.

### What changes

- Only that word is added or removed. Other option words, the fold sign (`-` or `+`), the title and the body stay as they are, and turning an option on and off again gives back exactly the original text.
- Each change is one undo step. Choosing the state the block already has writes nothing.
- In nested callouts the innermost one around the cursor changes. A callout inside another has no button; use the right-click menu or the command.
- **Featured quote** is only for a callout that is not inside another: on a nested quote callout it is greyed with the reason. One already featured can still be turned off.
- **A hero fills the width**, so choosing Hero replaces an image's size: `![[harbour.jpg|300]]` becomes `![[harbour.jpg|hero]]`, and Undo brings the size back. Turning Hero off removes only the word `hero`.
- **Alt text is your own words**, so an image with alt text is not offered Hero: the item is greyed with the reason ("remove the alt text first").

## Inserting a block

Four of the theme's blocks can be inserted ready-made: a **featured quote**, a **credited quotation** (a quotation ending in its source), a **bare callout** and a **captioned image**. They are under **Insert Composure block** in the editor's right-click menu, and in the commands **Insert featured quote**, **Insert credited quotation**, **Insert bare callout** and **Insert captioned image…**.

<img src="../media/guide/guide-insert-light.jpg" width="480" alt="The editor's right-click menu, ending in Insert Composure block: Featured quote, Credited quotation, Bare callout, Captioned image…">

The Markdown is what the theme's guide shows, and the cursor is left where the text goes:

```markdown
> [!quote|feature]
> You do not visit this town. You slow down until it lets you in.
> - A guide in the Plaza Mayor

> The light comes in low along the painted walls.
> - A letter home, 1962

> [!note|bare]
> Take water, and coins for coffee.

<figure>
  <img src="images/harbour.jpg" alt="">
  <figcaption>The harbour at dawn</figcaption>
</figure>
```

- **With text selected**, the quote, quotation or callout goes around it, and the placeholder Source is selected for you to type over. A selection that already ends in its source keeps it, and a selected plain quotation is changed instead of being quoted twice.
- **Without a selection** the block goes at the cursor, set apart by blank lines. In the middle of a paragraph it splits the paragraph there; in a heading or a list item it goes after that line.
- **A captioned image** asks for an image in the vault, the most recently changed first, and writes `<figure>` markup with the image's path from the top of the vault. It goes after a selection, never around it. The image's `alt` is empty: describe the picture there for people who cannot see it.
- **Not offered** inside properties, fenced code, a table, a quotation or a callout, where it would break what is there. A selection may hold a whole one.
- Each insertion is one undo step.

## Checking a note's classes

Obsidian ignores a class it does not know, without saying so. The command **Check this note's Composure classes** finds Composure classes that do nothing or conflict, and lists each with its fix and a switch.

<img src="../media/guide/guide-check-light.jpg" width="600" alt="The Check Composure classes panel: three classes that do nothing, each with its fix and a switch, and the buttons Cancel and Apply 3 fixes">

Nothing is written until **Apply**, which makes the fixes switched on in one write; Cancel or Esc writes nothing. When there is nothing to fix it says so. It finds:

- **A class in the wrong case** (`Composure-Technical`; class names are case-sensitive) or **not quite spelt as the theme's** (`composure-wider`, `composure-tables-striped`, `composure-table-centre`), and changes it to the right one where it stands.
- **Several classes of one family**, and keeps the one in effect.
- **A Composure class in the old `cssclass` property**, which Obsidian ignores, and moves it to `cssclasses`. Other classes there stay where they are.
- **Several classes written as one text value**, which Obsidian ignores, and writes them as a list.

What counts as a near miss: one slip in a name (a letter added, missing, wrong or swapped), two when the class's last word has eight letters or more, and a few names taken from the menus' labels (`composure-full-width`). Case, underscores and stray spaces do not count as slips.

- A fix never changes which class is in effect: when the note already has a style, a misspelt second style is removed, not corrected.
- A class that is not close to exactly one Composure class (`composure-mine`) is taken as yours and never listed.
- A list item holding several classes with spaces between them is not found.

A note with such a class also shows a greyed line in the Style or Width menu and in the file menu, with **Check this note's classes…** under it.

## Theme settings

Settings → Composure Companion holds every Composure theme setting and the plugin's own, in six groups:

| Group | Settings |
| --- | --- |
| **Essentials** (open when the page opens) | [Default note style](#a-default-note-style), Page title, Properties display (List or Strip), Light palette, Dark palette |
| **Properties** (the plugin's own) | Folded on open, Default visibility, Visibility rules; see [Properties display](#properties-display) |
| **Tables and embeds** | A note style, and for that style: Row numbers, Stripes, Gridlines, Aligned figures, Small text, No wrapping, Centred, Wide tables, Seamless embeds; see [The same look in every note of a style](#the-same-look-in-every-note-of-a-style) |
| **Page elements** | Monochrome callouts, Diagram alignment |
| **Fonts and text** | Sans-serif, Serif, Text width, Line spacing |
| **Colours** | Light and Dark background contrast, Link colour |

<img src="../media/guide/settings-light.jpg" width="640" alt="The settings page: Essentials open, with Default note style, Page title, Properties display, Light palette and Dark palette, and the other groups folded">

Every group but Essentials starts folded. Click its heading, or press Enter or Space on it, to unfold it; folded, it lists what it holds and names any setting changed in it, with the note styles for Tables and embeds. Each menu marks its default, and a changed setting has a button that restores the default.

- A change applies at once and is saved with the plugin's settings. Nothing is written to notes.
- A setting at its default adds nothing to the page, so an untouched install looks exactly like the theme alone.
- The settings apply only while Composure is the active theme. Choosing another theme, or turning the plugin off, removes everything the plugin added.
- **Link colour** has a light and a dark colour; the one for the current mode is used. The reset button restores both defaults.
- **No setting changes a note style's own width, headings, callout layout or table alignment**: a note chooses its width with the Width menu.
- The settings replace the theme's old Style Settings options. See [Known limits](#known-limits) if that plugin is still enabled.
- Obsidian's settings search does not list these settings: it reads only settings pages declared through Obsidian 1.13's API, and the plugin supports Obsidian 1.4.4.
- The page lists exactly the settings the theme declares in its settings contract, which the plugin carries a copy of. A new theme setting reaches the page in a new plugin version; the plugin never fetches anything.

## Properties display

Settings → Composure Companion → **Properties**. (The theme's own Properties display setting, List or Strip, is under **Essentials**.)

It is display only: a hidden property stays in the note, in Source mode and in Obsidian's own Properties panel, and nothing is written to a note.

<img src="../media/guide/guide-rules-light.jpg" width="640" alt="The Properties group: Folded on open, Default visibility, and the Visibility rules heading with its add button, above one rule: cssclasses, Never shown">

### Folded on open

On by default. Each note opens with Properties folded, in Reading View and Live Preview. Unfolding is never undone while the note stays open; opening another note in that tab folds again. The plugin folds without saving, so Obsidian's remembered fold for the note is untouched (but see [Known limits](#known-limits)).

<img src="../media/guide/props-folded-light.jpg" width="480" alt="A note with its Properties folded to one line, Properties · 11, with Show all at the end of the line">

### Visibility rules

A list of rules, each **Always shown**, **Shown if not empty** or **Never shown**, plus a rule for every property no rule matches (**Default visibility**, Shown if not empty by default). The default list has `cssclasses` as Never shown. Each rule has a condition: a property's name, or a pattern that several names match. Case makes no difference, as in Obsidian.

| Rule | What it means |
| --- | --- |
| **Always shown** | Kept on the folded line, under the Properties heading, so a status or date stays in sight while the rest is folded |
| **Shown if not empty** | Hidden while it has no value (empty text, list, tags, number, date or an unset checkbox), except while you are editing it |
| **Never shown** | Hidden, open or folded |

- **`*` in a condition stands for any characters.** `project*` matches project-code, project_owner and project status; `*date` matches every name ending in "date"; `*draft*` every name containing "draft". Use as many as you like: `project*due*` matches a name that starts with "project" and has "due" somewhere after it.
- **The most specific rule wins**, wherever it stands in the list. `project*: Never shown` with `project-status: Always shown` hides every project property except the status. More specific means more characters besides the `*`, so a property's whole name beats any pattern. If two patterns match a property and the wrong one wins, add a rule for that property's name.
- **+** beside the Visibility rules heading adds an empty rule at the end of the list; type its condition, a property's name or a pattern with `*`. Any rule's condition can be edited where it stands, and a change applies as you type.
- If two rules have the same condition, the upper one counts. The lower one is greyed and has a warning icon in its box; select the icon to go to the other rule.
- A rule left without a condition is not kept.

### Show all

**Show all** at the end of the Properties heading line (and the command **Show or hide hidden properties**) shows every property in every note until you switch it back with **Hide again**. It is not saved: Obsidian starts with the rules on.

### In the Strip layout

The rules and folding work the same in the theme's Strip layout: the folded line keeps the Always shown properties, which flow as a strip, and Show all brings back hidden properties in the strip, except `cssclasses`, which the theme always leaves out of the strip. `cssclasses` is visible in the List layout (with Show all, or a rule other than Never shown) and in Source mode, and the plugin's menus change it.

## Commands

All are in the command palette under "Composure Companion", and are offered only while a Markdown note is active and Composure is the active theme. No hotkeys are set; assign your own in Settings → Hotkeys. They are the quickest way to use the plugin on a phone.

| Command | What it does |
| --- | --- |
| Choose note style and width… | Opens both groups in one menu |
| Set note style: Everyday | Removes the style class, or writes `composure-everyday` under another [default](#a-default-note-style) |
| Set note style: Technical, Editorial, Portfolio | Sets that note style |
| Use the default note style | Removes the style class |
| Set width: Standard, Wider, Full width | Sets that width |
| Use the note style's default width | Removes the width class |
| Set Properties layout: Default | Removes the Properties layout class |
| Set Properties layout: List, Strip | Sets that layout for this note |
| Choose note options (tables, embeds, Properties)… | Opens the [Note options](#note-options) panel |
| Style this block… | The options of the callout or image under the cursor |
| Insert featured quote, Insert credited quotation, Insert bare callout, Insert captioned image… | [Inserts that block](#inserting-a-block) |
| Check this note's Composure classes | Opens the [class check](#checking-a-notes-classes) |
| Show or hide hidden properties | The same as [Show all](#show-all) |

## What is written, and when

The plugin writes to a note in two ways only: the `cssclasses` property, for styles, widths, Properties layout, table styles and the class check; and the text of one block at the cursor, for block options and insertions.

- **Only on an explicit choice.** Nothing is written when the plugin loads, when Obsidian starts or when a note is opened. This was checked by comparing every note's modification time across a reload and across opening notes.
- **The note the menu was opened for.** The note is fixed when the menu opens or the command runs: switching to another note before picking writes to the original note only. A renamed or moved note is followed. A deleted note is never recreated: the notice says it is gone and nothing is written.
- **No write when nothing changes.** For a choice the note already has, or a value the plugin refuses, the file and its modification time stay untouched.
- **Fresh data.** The change is worked out from the properties as they are at the moment of writing, so classes added meanwhile by another pane, sync or an external editor are kept.
- **Note text only at the cursor.** A block option touches only the callout's first line or the image's alt text. An insertion adds its block and the blank lines around it, replaces only the spaces where it splits a line, and quotes the selected text without changing its words. Each is one undo step.
- **Several notes only after a confirmation**, with counts; each note is then written separately through the same path.
- **Nothing under another theme.** While Composure is not the active theme, no menu item or command that writes is offered.
- **Failures are reported, never hidden.** Unsupported values, properties Obsidian cannot read, a file that cannot be written (for example read-only) and any other error show a notice ending "The note was not changed." The notice repeats the system's message as it comes (for example `EACCES: permission denied` with the file's path). There is no success notice unless the write completed.
- **Other classes are left alone.** Choosing in one family (style, width or Properties layout) replaces that family's classes with one, in the place of the first, and never touches other families' classes or your own. Unrelated classes keep their order, case and duplicates. When a removal leaves no class, the `cssclasses` property is removed.
- **Display features write nothing.** The Properties display and the theme settings change only what is shown, and are saved in the plugin's own `data.json`.
- **Clean when turned off.** Buttons, menu entries, commands and the Properties display are removed when the plugin is disabled. No polling and no network.

## What Obsidian's serializer may change

For properties the plugin changes only `cssclasses`, but Obsidian writes the whole of a note's properties back through its own YAML serializer (the same one its Properties editor uses). Observed in Obsidian 1.15.1, and again in 1.16.2, on the first write to a note:

- Comments in the properties are removed (`# reviewed weekly`, trailing `# comment`).
- Quotes that YAML does not need are dropped (`"Release runbook"` → `Release runbook`, `"yes"` → `yes`, `'single quoted'` → `single quoted`). `yes` stays a string for Obsidian (YAML 1.2), but older YAML 1.1 tools read it as true.
- Flow lists become block lists (`[a, b]` → one `- item` per line).
- Numbers are rewritten in their plain form: `1.0` → `1`, `0x1F` → `31`, `007` → `7`.
- `null` becomes an empty value; a folded block (`>`) becomes a single line (same text; 1.16.2 writes that line as a `|` block).
- Key order, dates and date-times, long lines, literal blocks (`|`) and non-Latin text were kept.
- When a removal (Everyday or another default, the default width, the Default layout) removes the last property, Obsidian removes the whole, now empty, properties block.

Notes the plugin does not write are not touched. If a note's property formatting matters, edit `cssclasses` by hand instead.

## The `cssclasses` values it accepts

Checked in Obsidian 1.15.1 and 1.16.2 (macOS), in Reading View and Live Preview:

| `cssclasses` value | What Obsidian applies | What the plugin does |
| --- | --- | --- |
| absent | nothing | A choice adds the property at the end of the properties |
| `cssclasses:` (empty), `""`, `[]`, only spaces | nothing | A choice writes a list; a removal (Everyday, the default width, the Default layout) leaves it alone |
| a list of strings | each item as a class; an item containing a space is skipped | Edited in place |
| one class as text (`cssclasses: composure-technical`) | that class | Read as that class; reselecting it writes nothing |
| several classes as text, space-separated (`cssclasses: composure-technical wide`) | **nothing at all** | Read as those classes; any change writes them back as a list, which Obsidian then applies |
| text with a comma (`a, b` or `a,b`) | `a,b` as one literal class; `a, b` nothing | Refused as ambiguous |
| a number, true/false, a map, a list holding a non-text item | nothing; from such a list, 1.16.2 applies the text items | Refused with a notice; the note is not changed |
| legacy `cssclass` (singular) | nothing (ignored by 1.15.1 and 1.16.2) | Ignored and kept, except by the class check |

A refused value is never overwritten: fix it in Properties or the source, then choose again.

## Classes and option words

Everything the plugin writes, for typing by hand or for search:

| Family | Choice | Class in `cssclasses` |
| --- | --- | --- |
| Note style | The vault's default | none |
| | Everyday | `composure-everyday`, only while the default is another style |
| | Technical | `composure-technical` |
| | Editorial | `composure-editorial` |
| | Portfolio | `composure-portfolio` |
| Width | The style's default | none |
| | Standard | `composure-standard` |
| | Wider | `composure-wide` |
| | Full width | `composure-full` |
| Properties layout | Default | none |
| | List | `composure-properties-list` |
| | Strip | `composure-properties-strip` |
| Tables and embeds | Each switch | See [Tables and embeds](#tables-and-embeds) |
| | Without the style's table looks | `composure-table-plain` |
| | Without the style's seamless embeds | `composure-embed-framed` |

Exactly these spellings; class names are case-sensitive, so a menu choice leaves `Composure-Technical` alone, and only the class check, on your say, corrects it.

In a note's text: `bare`, `boxed` and `feature` among the space-separated words after the pipe of a callout's first line (matched without regard to case, as the theme does), and `hero` as an image embed's alt text.

## Without the plugin

Turn the plugin off, or open a note on a device without it, and nothing is lost:

- Every class and option word is still in the note, and the theme still reads it, so the note looks the same.
- Theme settings changed on the plugin's page go back to the theme's defaults; they are kept in the plugin's `data.json` for when you turn it on again.
- Properties are shown in full, as Obsidian shows them.
- Under another theme the classes do nothing and harm nothing; they are there when you come back to Composure.

## Known limits

- **Platforms.** Tested on macOS desktop only, with Obsidian 1.15.1 and 1.16.2 (1.16.2 with both its older and its current installer); phones only in desktop mobile emulation (commands present, the header buttons and menus reachable). iOS, Android, Windows, Linux, real sync arrival and screen readers are untested.
- **Obsidian versions.** It needs Obsidian 1.4.4. Setting several notes at once from the file list needs 1.4.10, which added that menu. Versions before 1.15.1 are untested.
- **Menus on macOS.** macOS uses native menus by default; Obsidian then draws the same items (ticks, greyed lines) with the system menu. The pictures here were taken with Obsidian's own menus.
- **The file menu.** Obsidian puts plugin groups after its own items, so "Style" comes after "Delete file". Plugins cannot add submenus, so the choices are listed flat.
- **Captioned images.** A captioned image is HTML, so Obsidian does not treat its path as a link: renaming or moving the image does not update it. In Live Preview the credit under a plain quotation shows as typed (`- Source`), as the theme's guide explains.
- **Right-click on a drawn callout.** The editor's right-click menu has the block options only in a callout or on an image, and the insertions only outside them. In Live Preview, right-clicking a callout as it is drawn opens Obsidian's own callout menu, which plugins cannot add to; use the swatch-book button on the callout, click into the callout first, or use **Style this block…**. An image drawn in Live Preview has Hero in its own menu.
- **The block buttons** sit in Obsidian's hover bar on a drawn block, which is not something Obsidian promises to keep. If a future Obsidian changes the bar, the buttons may be placed differently or missing; the menu and the command still work.
- **Unreadable properties.** When a note's properties cannot be parsed, the menus tick what a note without classes has (the default note style, its default width, the Default layout); choosing anything then shows a notice and writes nothing.
- **Remembered folds.** Obsidian saves a note's fold itself when the note switches between Reading View and Live Preview while folded. A note folded by the plugin and then switched may therefore stay remembered as folded after the plugin is disabled; unfold it once to reset.
- **Folding on open** relies on a part of Obsidian that is not public. The plugin checks for it first, so on a version without it notes simply open as Obsidian leaves them.
- **Visibility rules on old iPhones and iPads.** The rules need iOS 16.4 or later. Without it every property is shown, and folding still works. Every desktop Obsidian the plugin supports is fine.
- **Empty values.** The empty-value rules follow how Obsidian 1.15.1 and 1.16.2 draw each property type. Obsidian 1.16 changed how it draws dates: plugin versions up to 1.0.2 do not hide an empty date there. A later Obsidian may draw them differently again, and a property type added by another plugin is treated as never empty.
- **Style Settings.** If the archived Style Settings plugin is still enabled with Composure's options, it puts its own classes on the page beside the plugin's, and the two can disagree. Turn Style Settings off for Composure; the theme no longer offers its options there.
- **Show all in the Strip layout** does not bring back `cssclasses`: the theme leaves it out of the strip. Use the List layout or Source mode to see it.
- **Settings search.** Obsidian's settings search does not list the plugin's settings.
