# Composure Companion

![Composure Companion, the easy way to use the Composure theme: style and width menus, block styles for callouts, quotes and images, table styles, theme settings and tidy Properties, beside a wall of the plugin's menus and panels](https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/listing/01-features.jpg)

Composure Companion is the easy way to use the [Composure](https://github.com/rztaylor/Composure) theme. Composure gives every note its own look: Everyday for lists and plans, Technical for runbooks, Editorial for essays, Portfolio for photo journals, each at the width that suits it. By hand, that means remembering class names and typing them into a note's properties. With the plugin, it is two buttons in the note's header.

The rest of the theme comes within reach the same way. A button on each callout, quote and image styles that block where it stands. A panel tries table styles on the note in front of you before anything is saved. One settings page holds the theme's palettes, fonts and spacing. And Properties open folded, with the empty ones out of sight.

Your notes stay plain Markdown. The plugin changes a note only when you choose something, and all it writes is what you could type yourself. No network requests and no tracking.

To install it, open Settings, Community plugins, search for **Composure Companion**, then install and enable it, or start from [its page in the directory](https://community.obsidian.md/plugins/composure-companion). It needs the [Composure theme](https://community.obsidian.md/themes/composure). To install by hand instead, see [Manual install](https://github.com/rztaylor/composure-companion#manual-install) near the end.

## Two buttons, any note

**Style** and **Width** sit in the header of every note. Pick Everyday, Technical, Editorial or Portfolio from one, and Standard, Wider or Full width from the other; the menu ticks what the note has now. There are no class names to remember, and any width goes with any style.

Mostly technical notes? Make Technical the default note style on the settings page, and every note that has not chosen a style follows it, with nothing written to the notes.

![The Style menu open on an essay, with Editorial ticked, and the Width menu open on a release checklist, with Wider ticked](https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/listing/02-style-and-width.jpg)

## A whole folder at once

Moving a vault to Composure? Select notes in the file list and right-click: the same Style and Width choices are there. The plugin counts what will change and asks before it writes anything, then tells you how it went.

![Five notes selected in the file list, with Style and Width choices at the end of their right-click menu](https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/guide/guide-several-dark-menu.jpg)

## Style each block where it stands

As you edit, a button appears on each callout, quote and image. Make one callout bare or boxed, feature the quotation that matters, or turn a photograph into a full-width hero. One word is added to that block's Markdown, and choosing again takes it away.

![The block button's menu on an image, offering Hero image, and on a callout, offering Bare callout and Boxed callout](https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/listing/03-blocks.jpg)

## Insert the theme's blocks

A featured quote, a credited quotation, a bare callout or a captioned image, from the right-click menu or the command palette. Select some text first and the quote goes around it. The Markdown is exactly what the theme's guide shows, with the cursor left where your words go.

<img src="https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/guide/guide-insert-light.jpg" width="480" alt="The editor's right-click menu, ending in Insert Composure block: Featured quote, Credited quotation, Bare callout and Captioned image">

## Try table styles on the note itself

A third button, **Note options**, opens a panel beside the note. Row numbers, stripes, gridlines, aligned figures, small text and more. Flip a switch and the note behind the panel changes at once, so you choose by looking. Nothing is written until you press **Done**, and **Cancel** puts the note back exactly as it was. The same panel lays out the note's Properties as a list or a strip.

Want every technical note to have gridlines and stripes? Switch them on once for that style on the settings page.

![The Note options panel beside a note, with Row numbers and Stripes switched on and the note's table already showing both](https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/guide/tables-dark.jpg)

## The whole theme on one page

Palettes for light and dark, fonts, text width, line spacing, background contrast and link colour: every Composure setting is on the plugin's settings page, in groups that fold away. Changes show at once. Each menu marks its default, and a changed setting has a button to restore it.

![The settings page, half in light mode and half in dark: Page title, Properties display and the two palettes, above the folded groups](https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/listing/04-settings.jpg)

## Properties, out of the way

Every note opens with its Properties folded, so it starts with its text. Unfold them and the empty ones are hidden, with **Show all** a click away. Your own rules decide the rest: keep `status` in sight even when folded, never show `cssclasses`, hide everything that starts with `draft`. It only changes what is shown; nothing is removed from the note.

![One note's Properties without the plugin, eleven rows with four empty, and with it, six rows and a Show all button](https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/listing/05-properties.jpg)

## A check for classes that do nothing

Typed `composure-wider` by hand, or `Composure-Editorial` with capitals? Obsidian ignores a class it does not know, without a word. **Check this note's Composure classes** finds the near misses, the conflicts and the ones in the wrong property, and offers each fix with a switch. Nothing changes until you apply.

![The Check Composure classes panel listing three classes that do nothing, each with its fix and a switch, above Cancel and Apply 3 fixes](https://raw.githubusercontent.com/rztaylor/composure-companion/main/docs/media/guide/guide-check-light.jpg)

## Nothing is locked in

The theme never depends on the plugin, and neither do your notes. Everything the plugin writes is something the theme already reads and a person could type:

- **Style: Technical** puts `composure-technical` in the note's `cssclasses` property.
- **Width: Wider** puts `composure-wide` there, and **Stripes** puts `composure-table-striped`.
- **Bare callout** adds one word to that callout's first line: `> [!tip|bare]`.
- **Featured quote** does the same for a quote: `> [!quote|feature]`.
- **Hero image** adds one word to that image's link: `![[harbour.jpg|hero]]`.
- **Theme settings and Properties rules** write nothing in any note; they are saved with the plugin's settings.

Turn the plugin off and every note looks as it did, because the theme is still reading the same words. And the plugin is careful about writing at all:

- **Only when you choose.** Nothing is written when Obsidian starts, when the plugin loads or when a note is opened.
- **Never when nothing would change.** Choosing what a note already has leaves the file, and its modified time, untouched.
- **Several notes only after you confirm**, with a count of what will change.
- **Failures are said out loud.** If a note cannot be changed, a notice says why and ends "The note was not changed."
- **Nothing under another theme.** While Composure is not the active theme the plugin steps aside: no buttons, menus or commands.

### What Obsidian's serializer may change

The plugin changes only `cssclasses`, but Obsidian writes a note's properties back through its own serializer, as its Properties editor does. The first time that happens to a note it may tidy the rest: comments in the properties are removed, quotes that are not needed are dropped, and lists and numbers are rewritten in their plain form. The words and values stay the same. The user guide has [the full list](https://github.com/rztaylor/composure-companion/blob/main/docs/user/Guide.md#what-obsidians-serializer-may-change); if a note's property formatting matters, type the class by hand instead.

## Quick start

1. Install the [Composure theme](https://community.obsidian.md/themes/composure) and choose it under Settings, Appearance. Then install and enable Composure Companion.
2. The plugin asks one question: do your notes take their title from the file name, or from a heading you write? Either answer can be changed later in its settings, and no note is changed.
3. Open a note and use the new buttons in its header: **Style** (the swatch-book icon), **Width** (the arrows) and **Note options** (the sliders).
4. In Live Preview, move the pointer over a callout, quote or image and use the swatch-book button that appears on it.
5. Open Settings, **Composure Companion** for palettes, fonts and the Properties rules.

Everything is also in the command palette, which is the quickest way on a phone: type "Composure" to set a style or width, style the block under the cursor, insert a block, open the note options or check a note's classes. None has a hotkey until you set one.

The [user guide](https://github.com/rztaylor/composure-companion/blob/main/docs/user/Guide.md) covers everything else: every menu, command and setting, the Properties rules, what is written and when, and the `cssclasses` values the plugin accepts.

## Known limits

- **Needs the Composure theme.** Under any other theme the plugin does nothing but say so, and switches itself on when you choose Composure.
- **Tested on macOS**, with Obsidian 1.15.1 and 1.16.2. Windows, Linux, iOS and Android have not been tried on real devices yet; on a phone it has only been checked in Obsidian's mobile emulation. If something looks wrong, please [open an issue](https://github.com/rztaylor/composure-companion/issues) with a screenshot.
- **Needs Obsidian 1.4.4 or later**, and 1.4.10 for setting several notes at once.
- **Block buttons are for editing.** They appear in Live Preview, not in Reading View. A callout inside another callout has no button: use the right-click menu or the command **Style this block…**.
- **A captioned image is HTML**, so Obsidian does not update its path when the image is renamed or moved.
- **Obsidian's settings search** does not list the plugin's settings; open its page instead.
- **Style Settings.** If the archived Style Settings plugin still holds Composure options, turn it off for Composure: the two can disagree.

The user guide lists [the rest](https://github.com/rztaylor/composure-companion/blob/main/docs/user/Guide.md#known-limits).

## Manual install

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/rztaylor/composure-companion/releases/latest).
2. Put them in a folder called `composure-companion` inside your vault's `.obsidian/plugins/` folder.
3. Reload Obsidian, then enable Composure Companion in Settings, Community plugins.

## Contributing

Bug reports and ideas are welcome as [issues](https://github.com/rztaylor/composure-companion/issues). To build or test the plugin, see [CONTRIBUTING.md](https://github.com/rztaylor/composure-companion/blob/main/CONTRIBUTING.md); what the plugin owns and how its code is laid out is in [docs/boundary.md](https://github.com/rztaylor/composure-companion/blob/main/docs/boundary.md).

## Licence

[MIT](https://github.com/rztaylor/composure-companion/blob/main/LICENSE), copyright Robert Taylor. The released `main.js` bundles no third-party code. The photographs in the pictures have [their own licence](https://github.com/rztaylor/composure-companion/blob/main/docs/media/LICENSE.md).
