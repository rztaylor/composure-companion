# Changelog

Notable user-facing and release changes. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow semver.

## [Unreleased]

### Added

- **Default note style**, the first setting in Essentials: Everyday, Technical, Editorial or Portfolio for every note that names no style. Nothing is written to notes, and a note's own style still wins. Under a default other than Everyday, choosing Everyday for a note writes `composure-everyday`, and the Style button's tooltip marks a note that follows the default ("Style: Technical (default)"). It needs a Composure theme later than 1.0.1.
- The command **Use the default note style** removes a note's style class, so that it follows the default.
- **Tables and embeds**, a new group on the settings page: choose a note style, then switch on row numbers, stripes, gridlines, aligned figures, small text, no wrapping, centred tables, wide tables or seamless embeds on or off for every note of that style. Nothing is written to notes. It needs a Composure theme later than 1.0.1.
- **Wide tables**, in the settings and in the panel on a note: a table with too many columns for the text may grow wider than it, as Portfolio's always could, or stay within it.
- The Tables and embeds panel on a note starts from what the note really has, its style and the settings included, and can switch any of it off for that note alone. It then writes `composure-table-plain`, `composure-embed-framed`, `composure-table-left` or `composure-table-contained`, which the class check knows too.

### Changed

- **Note options**, a third button in the note's header, to the right of Width, opens the panel for tables and embeds. The panel now has the note's Properties layout too, shown on the note at once and saved with the rest by Done. Both have left the Style menu, which lists only the note styles. The command "Choose table styles and embeds…" is now "Choose note options (tables, embeds, Properties)…"; a hotkey set for it still works.
- **The Note options panel is easier to read.** It says that it changes this note only and links to the settings for all notes, its lines stand only under the headings, and similar switches are together. The Properties layout is three buttons, Default, List and Strip, with a note of what Default is now. "Default" was "Vault setting", in the command "Set Properties layout: Default" too; a hotkey set for it still works.
- **Seamless embedded notes** has moved from Page elements to Tables and embeds and is set per note style. If you had it on, it is on for all four.
- Visibility rules are edited where they stand. Every rule's condition is a text box, and a + button beside the Visibility rules heading adds an empty rule at the end, ready to type in; the separate "Add a rule" row is gone. A rule left without a condition is not kept.
- A visibility rule's condition can have any number of `*` (`project*due*`). Before, one `*`, or one at each end, was the limit.
- The most specific visibility rule wins, wherever it stands: `project*` as Never shown with `project-status` as Always shown hides every project property except the status. Before, the first matching rule in the list won. **Move up** and **Move down** are gone, as the order no longer matters. A list with its specific rules above its broader ones works as before; if two patterns match the same property, a different one may win now.
- A rule with the same condition as one above it has a warning icon in its box.

### Fixed

- The Tables and embeds panel showed Centred as off on Everyday, Editorial and Portfolio notes, whose tables are centred, and switching it on changed nothing. It is now on there, and switching it off puts the tables at the left.
- On the settings page the group headings start at the page's edge and the settings of a group are indented under them. It was the other way round. The visibility rules are indented under their own heading, so they no longer look like a separate group.

## [1.0.3] - 2026-12-24

### Changed

- Checked on Obsidian 1.16.2 as well as 1.15.1 (macOS desktop): the style, width and Properties commands and menus, setting several notes at once, the four insertions, the block options, the Properties fold and visibility rules, the class check, Tables and embeds, the settings page, a pop-out window and phone-sized mobile emulation. The guide's tables of what Obsidian does with `cssclasses` values and how it rewrites properties were read again on 1.16.2.

### Fixed

- On Obsidian 1.16 an empty date or date-and-time property is hidden again under **Shown if not empty**. Obsidian 1.16 draws dates with its own date field, which the plugin did not recognise as empty, so those rows stayed visible while other empty properties were hidden. Earlier Obsidian versions are unaffected.

## [1.0.2] - 2026-12-23

### Changed

- The style button appears only on the kinds of callout Obsidian defines. A callout of another kind, such as a Patchwork collage or another plugin's block, no longer gets it; the right-click menu and the command still offer the options there.

### Fixed

- "Add property" works again. With empty properties hidden (the default), the new, unnamed row was hidden before the cursor could go into it, so the button seemed to do nothing. A row with no name yet is now never hidden.
- The buttons that appear on a callout in Live Preview have a backing of their own, as they do on images, so a callout's text no longer shows through the icons where it reaches the top corner (most visibly in a bare callout).

## [1.0.1] - 2026-12-22

### Fixed

- Turning the plugin off, or choosing another theme, no longer leaves a Show all button behind in a note that was scrolled down in Reading View.

## [1.0.0] - 2026-12-22

The first release. Nothing has been published before it, so this section describes the plugin as it is. It needs the [Composure](https://github.com/rztaylor/Composure) theme and does nothing under another theme.

### Added

- On first use the plugin asks whether your notes take their title from the file name or from a heading you write, and sets the theme's Page title to suit. It asks once, and you can change the answer on the settings page.
- The plugin works only while Composure is the active theme. With another theme it adds nothing, and says so when it loads.
- Every Composure theme setting on the plugin's own settings page, in groups that fold: Essentials (page title, Properties display, light and dark palettes), open when the page opens; the plugin's Properties settings; Page elements (monochrome callouts, seamless embeds, diagram alignment); Fonts and text (sans-serif, serif, text width, line spacing); and Colours (background contrast, link colour). A folded group lists what it holds and names what is changed in it; each menu marks its default, and a changed setting can be restored with one button. A change applies at once and is kept; at its default a setting adds nothing. They apply only while Composure is the active theme and are removed when another theme is chosen or the plugin is turned off.
- Pick a note's style (Everyday, Technical, Editorial, Portfolio) and width (Standard, Wider, Full width) from two buttons in the note's header, Style and Width, each with its own menu; or from the file menu or the command palette. Everyday is a note without a style class, so choosing it removes the class. Each menu ticks the choice in effect, the note's own or, for the width, the note style's default (Technical opens Wider, the others Standard), and each button's tooltip names it ("Style: Everyday", "Width: Standard (default)"). Choosing a width writes that class even when it equals the default; the "Use the note style's default width" command removes it. Several classes of one kind are flagged and repaired only when you choose. Only the note the menu was opened for is changed, only its Composure classes in `cssclasses`, and only when you choose. A no-op, an unsupported value, unreadable properties or a failed write is reported in a notice and nothing is written. Obsidian may reformat the note's frontmatter when it writes (comments, quotes, number formats); see the README.
- A swatch-book button on top-level callouts and images in Live Preview opens their options.
- Visibility rules are a list in the order you choose, and the first rule that matches a property decides it. A rule's name may use `*` for any characters (`Wibble *`), so one rule covers a family of properties.
- Featured quote is offered only on a callout that is not inside another.
- Make a callout bare (an icon, a thin rule and the text) or boxed (kept in a tinted box in an Editorial note, whose callouts are otherwise bare; choosing one removes the other), a quote callout a featured quote, or an image a hero, from the editor's right-click menu, an image's menu in Live Preview or the command "Style this block…". The plugin adds or removes just that word in the note's text, as one undo step.
- Insert a featured quote, a quotation with its source, a bare callout or an image with a caption, from the command palette or the editor's right-click menu. Selected text is wrapped, the cursor is left where the text goes, and each insertion is one undo step.
- Set the style or width of several notes at once: select them in the file explorer and right-click. A confirmation counts what will change, and a notice reports what was changed, already set, refused or skipped.
- Turn the theme's table styles (row numbers, stripes, gridlines, aligned figures, small text, no wrapping, centred) and seamless embeds on or off from a panel: "Tables and embeds…" in the Style menu, or a command. Each switch shows on the note at once without saving; Done saves all of them in one write, and Cancel or Esc leaves the note as it was.
- Check a note for Composure classes that do nothing or conflict, with the command "Check this note's Composure classes": the wrong case, a near miss such as `composure-wider`, several styles or widths at once, or a class in the old `cssclass` property. Each problem is listed with its fix, and nothing changes until you apply. The Style and Width menus point to it when a class does nothing.
- Lay out one note's Properties as a list or as a strip whatever the theme's Properties display setting says, from the Style menu or the commands "Set Properties layout: List", "Strip" or "Vault setting" (which removes the class).
- Properties stay out of the way. Notes open with Properties folded, and a rule per property chooses whether it is always shown (kept on the folded line), shown if not empty, or never shown; `cssclasses` is hidden by default. Show all, on the Properties line or as a command, brings everything back. Display only: nothing is written to a note.
- Properties visibility rules and Show all also work in pop-out windows.
- Requires Obsidian 1.4.4 or later; setting several notes at once needs 1.4.10. The minimum is researched, not tested: only 1.15.1 is tested.
- Tested only on macOS desktop, with Obsidian 1.15.1. Windows, Linux, Android and iOS are untested in this release; on phones it was checked only in Obsidian's mobile emulation on a desktop (commands, header buttons and menus). Sync arriving while a menu is open and screen readers are untested. The known limits are listed in the README. Please report what you find on other platforms.
