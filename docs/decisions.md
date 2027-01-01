# Decisions

Decisions and deviations for Composure Companion, newest first. Each entry names its ticket. Decisions made before the split (COM tickets) are in the Composure repository's `docs/dev/decisions.md`.

## 2027-01-01: The Note options panel is remodelled (CCP-60)

- Owner (2027-01-01, on a screenshot): text about changing settings globally; the layout as radio buttons, Default, List and Strip, not a menu; lines only under section headings; similar switches together and in a logical order. The aim is a panel that is nicer to use and look at.
- **The order is the panel's own** (`PANEL_TOGGLES`): what is drawn on a table (Stripes, Gridlines, Row numbers), its text (Small text, No wrapping, Aligned figures), then its width and place (Wide tables, Centred), with a small gap between the three. `TOGGLES` stays the order classes are written in, and the settings page keeps the theme contract's order.
- **"Default" replaces "Vault setting" everywhere**, the command's name included, so that one thing has one name; command ids are unchanged. What the default is now moves from the label to the description, "Default is List." This replaces "Vault setting (List)" (CCP-59).
- **The text links to the settings page** (owner, 2027-01-01). `app.setting` is not public API, so it is checked first, and without it the same words are plain text. The link closes the panel as Cancel does, writing nothing: the panel starts from the settings and would be out of date once they change.
- The line above Cancel and Done is a fade, so that lines mean headings only. The panel is 340 px wide, from 320, which keeps more descriptions on one line.

## 2027-01-01: Commands are make commands, with the owner's standard names (CCP-61)

- Owner (2027-01-01): every npm command becomes a make command, because the owner's other projects use make. The Makefile is the only place a command is defined and `package.json` has no scripts, so the two cannot drift. `npm run vault` is now `make install`, `npm run dev` is `make watch` and `npm ci` is `make setup`. `make check` is what CI and the release workflow run. Entries below keep the names of their day.
- `make run` hands over to the theme's `make run`, which installs both and opens the vault, so opening and reloading live in one place.

## 2027-01-01: A third header button opens Note options, which has the Properties layout too (CCP-59)

- Owner (2027-01-01): the panel opens from an icon to the right of the width button, not from the Style menu, and holds the Properties layout as well. The Style menu is then the note styles only. This replaces the Properties group and "Tables and embeds…" in that menu (CCP-31, CCP-15).
- **Proposed: the name "Note options" and the icon `sliders-horizontal`.** "Tables and embeds" no longer says what the panel holds, and a table icon would say less. The settings group keeps its name, because it holds only those. The panel's command is renamed to match; its id (`choose-tables-embeds`) stays, so a hotkey set for it still works.
- **Properties come first in the panel**, as they do on the page, and so are seen without scrolling.
- **One Done, one write.** The layout previews and is saved with the switches (`src/core/noteOptions.ts`); each part keeps its own rules. A layout not chosen in the panel is not touched, so two layout classes in a note stay until one is chosen.
- The vault's choice is named in the menu, "Vault setting (List)", so that the panel says what is in effect (CCP-58).

## 2026-12-31: The panel and the settings know what a style does by itself; Wide tables (CCP-58, with Composure COM-128)

- Reported by the owner: the panel showed Centred as off on notes whose tables were centred. The plugin knew the note's classes and the vault's settings, but not a style's own defaults. The contract now states them (`default` on a style toggle), and the settings page, the panel and the classes on `body` all start from them. This replaces "Centred is offered for Technical only" (CCP-55).
- **An empty list is now a value**: Centred off in every style. A value equal to the default is not stored, as before.
- **A style's class on `body` stands for a change from its default**, so an untouched vault still puts nothing there.
- **Centred and Wide tables are written apart from the other table looks.** The theme has a class for on and one for off, so a note names one class, or none when its style already gives what is wanted, and it keeps following its style's other looks.
- **The Note style menu counts what is changed, not what is on**: with defaults counted, an untouched page would read "Everyday (1 on)".

## 2026-12-29: Table looks and seamless embeds per note style, and what the panel writes beside them (CCP-55, with Composure COM-127)

- Asked for by the owner: gridlines and stripes on for technical notes, without a class in each, with a menu to pick the style. The theme's contract is version 2 and has a new kind of setting, a switch for each note style. The page shows one style's switches at a time, starting at the default note style; the menu counts what is on for each, so nothing set for another style is hidden.
- **A value is the list of styles a look is on for.** Centred is offered for Technical only, because the contract names only that style: the others centre their tables already.
- **The panel shows what the note has, not only its classes.** A switch that was off while the table on screen had gridlines would be wrong. It says "On for all Technical notes" under a switch the vault sets.
- **Switching one of the vault's looks off for a note** writes the theme's opt-out and the looks the note keeps. The theme has one opt-out for all table looks, so the note stops following later changes to its style's table looks; the guide says so. When the looks the vault switches on are all on again, the opt-out and the classes that stood beside it go. A class the note named without an opt-out stays, and so does an opt-out while the vault switches nothing on: both were typed by hand.
- **Seamless embedded notes**, saved as one switch, is read as on for all four styles.
- A unit test applies every combination of switches to twelve `cssclasses` values under three vaults, and checks that the note ends with exactly what was wanted and that nothing else changed.

## 2026-12-29: A default note style, and when Everyday is a class (CCP-54, with Composure COM-126)

- Asked for by the owner for a vault of mostly technical notes. The theme has the setting again (it was removed in COM-92); the page offers it first in Essentials, as its contract has it.
- **Everyday is written as `composure-everyday` only while the default is another style.** Under the Everyday default it still removes the style class, so nothing changes for a vault that does not use the setting, and its notes stay clean. A note that already has `composure-everyday` keeps it when Everyday is chosen there: it is not wrong, and it matters again if the default changes.
- **Choosing the default's own style writes its class**, as choosing a width does, so the note keeps it if the default changes.
- **Going back to the default is a command**, "Use the default note style", as for the width. The menu keeps its four styles.
- The tooltip and notices say "(default)" for a style that comes from a default other than Everyday. Everyday as the default is shown as before.
- An older theme ignores the setting's class, so the notes would stay Everyday while the menu ticks the default. The guide names the theme version the setting needs; the plugin does not check the theme's version.

## 2026-12-29: Visibility rules are edited in the list, with an add button in the heading (CCP-56)

- Asked for by the owner, who found that the "Add a rule" row looked like one more setting. Every rule's condition is now a text box. The + button beside the heading's text adds an empty rule at the end and puts the cursor in it.
- **What a rule matches is its condition** (owner), not its name. The settings, the guide and the code say so. It is still saved under the key `name`, so that saved rules and older versions of the plugin keep working.
- **A change applies as it is typed**, like the page's other controls, and the page is not drawn again while typing, so the cursor stays. A half-typed condition can match other properties for a moment; the rules only change what is shown.
- **A rule without a condition is not saved.** The page keeps its own list while it is open, and saves only the complete rules. An empty rule shows no message: its example text says what to type.
- **Any number of `*`.** The rules are applied by CSS, so that a hidden property is never drawn first. CSS can test how a name starts and ends and what it contains, but not that one part comes after another, which was why `a*b*c` was refused. For such a condition the stylesheet now lists the property names in the vault that match it, read from Obsidian's metadata cache, and a name that first appears later is added when its note is saved. The names are collected only while a rule needs them. Checked in Obsidian 1.16.2: for twelve conditions and 363 names, the rows CSS hides are those the condition matches.
- **The most specific rule wins, not the first** (owner, replacing CCP-37's order). A broad rule followed by its exception, `project*` then `project-status`, is the natural way to write one, and under first-wins it silently did nothing. Last-wins was the alternative: it would only move the trap, and would turn round every list already saved. Specific means more characters besides `*`, then fewer `*`, then the list's order. That puts a condition before every broader one that contains it; a unit test checks this over all pairs of fourteen conditions. Saved lists with the specific rule first, as the guide advised, work as before.
- **Move up and Move down are gone**, because order decides nothing but exact ties. Two patterns that overlap without one containing the other (`project*` and `*date`) are settled by length, and a rule with the property's whole name overrides both.
- **The only warning left is for a repeated condition**, where the upper rule counts. The first version put a line of text under each rule with a problem, which the owner found heavy. Now the condition is greyed, with an icon inside its box with a tooltip; selecting it goes to the other rule, which also serves a phone, where there is no tooltip. It is not shown while the condition is being typed.

## 2026-12-29: On the settings page, what a heading holds is indented under it (CCP-53)

- Reported by the owner. Obsidian insets a heading row by the padding of a setting's box (16px), and the fold arrow added 20px, so a group's name stood 36px in while the boxes under it started at 0.
- Headings now start at the page's edge. A group's settings are indented by the arrow and its gap, so the boxes start in line with the heading's text. The Visibility rules heading lines up with the boxes of its group, and the rules are indented by the same step again.
- Measured in Obsidian 1.16.2 (macOS), light and dark. Not checked on earlier versions, which draw settings without boxes: there the settings are indented the same way.

## 2026-12-24: The plugin is checked on Obsidian 1.16.2 (CCP-50)

- Plugin 1.0.2 was run on Obsidian 1.16.2, first beside 1.15.1 on the 1.15.1 installer (Electron 43; with the theme's check, Composure COM-122), then alone on the 1.16.2 installer (Electron 45.3.4) on a copy of the test vault. By then 1.15.1 could no longer be started on this machine, so the second round has no side-by-side comparison.
- **Works as documented:** loading with no console errors; the header buttons and their menu; Style and Width in a note's More options; every style, width and Properties layout command, with the right `cssclasses` written and nothing written when nothing changes; setting three notes at once from the file list, with the confirmation and the refusal of a note whose `cssclasses` is a number; the four insertions and their refusal inside a callout; Style this block on a callout (Bare) and an image (Hero), on and off; the editor's right-click menu in plain text (insertions) and in a callout's source (block options, with the tick); Hero image in a drawn image's menu; the fold on open; Show all; a pop-out window (buttons, menu, a choice written); phone-sized mobile emulation (buttons 44px, the menu as a sheet, a choice written); the settings page (24 rows) and a theme setting and a plugin setting reaching `body` and coming off again; Check this note's Composure classes (two fixes offered and applied); Tables and embeds… (Stripes turned on and saved).
- **One defect, fixed in CCP-51:** an empty date was not hidden.
- **Read again and unchanged from the guide:** what Obsidian applies for each form of `cssclasses`, and what its serializer rewrites. Two details differ or were not noticed before and are now in the guide: from a list that holds a non-text item 1.16.2 applies the text items (the plugin still refuses to edit it), and a folded block becomes one line written as a `|` block.
- **Not checked on 1.16.2:** the editor's right-click menu on an image link in Source mode (in Live Preview 1.16.2 keeps the image drawn with the cursor in the line, so that menu is the drawn image's), the first-use question, the visibility rules editor beyond the default rule, real sync arrival, a real phone, Windows and Linux.

## 2026-12-24: An empty date is recognised in Obsidian 1.16's date field as well (CCP-51)

- Obsidian 1.16 draws a date or date-time value as its own field (`div.date-input`, with one editable segment per part) instead of the browser's `input[type=date]`. An empty one is `div.date-input.is-empty`; the plugin looked for `input.is-empty`, so on 1.16.2 an empty date row stayed visible under Shown if not empty. Found while trying the plugin on 1.16.2 (CCP-50).
- **The empty-value selector has both forms**, `input.is-empty` and `.date-input.is-empty`. Nothing is removed, so what Obsidian 1.15 and earlier draw matches as before. A row with the keyboard focus in one of the field's segments is still never hidden (`:focus-within`).
- Checked in Obsidian 1.16.2 on macOS (the 1.16.2 installer, Electron 45), Reading View and Live Preview: empty date and date-time hidden, a date with a value shown, an empty checkbox, number, text and list hidden as before, Show all brings every row back. Not run again on 1.15.1, which this machine can no longer start; the old form is held by the unit test. The class names are Obsidian's DOM, not public API.

## 2026-12-22: No visibility rule hides a row that has no name yet (CCP-47)

- "Add property" seemed to do nothing with the default settings. Obsidian inserts the new row empty and unfocused, then focuses its name field; Shown if not empty hid the row first, and focus fails on a row that is not drawn. Default visibility Never shown, or a rule such as `*`, did the same.
- **The unnamed row (`data-property-key=""`) is excluded from every Never shown and Shown if not empty selector.** Once the row has a name, the rules apply as before. Checked in Obsidian 1.15.1 on macOS only; the attribute is Obsidian's DOM, not public API, and if it changed the row would again be hidden, not something worse.
- Not changed: with Default visibility Never shown, a new property is hidden as soon as it is named and left, as that rule says.

## 2026-12-22: The block button goes only on Obsidian's own callout types (CCP-46)

- The owner saw "style this callout" on Patchwork collages, said it should not be there, and asked for care with callouts in general: many plugins write their own devices as callouts, and the button could interfere with them.
- **An allow-list, not a list of plugins.** The button is placed only on a callout whose type is one Obsidian defines (its documented types and aliases, any letter case; the list is in `src/core/blocks.ts`). Naming Patchwork's class would have fixed one plugin and left the next one to be found by a user.
- **The editor menu and the command are unchanged.** They act only when chosen, so they cannot get in another plugin's way, and they remain the way to style a callout of a custom type.
- **Accepted cost (owner, 2026-12-22):** a custom callout type made with a CSS snippet no longer gets the button, though Bare and Boxed do work on it; the menu and the command remain for it.
- Not changed: single pictures Patchwork floats or centres keep the image button.

## 2026-12-22: The buttons on a callout get a backing (CCP-45)

- In a bare callout the text reaches the top corner, and the hover buttons, which Obsidian backs on images but not on callouts, were drawn over it.
- **The plugin backs the bar it has put a button in** (`styles.css`), with Obsidian's own variables for the image bar's padding, radius and shadow, and an opaque background because what is under it is text. While the pointer is over the callout the bar hides the few characters beneath it, as it does on an image; no room is reserved, so the text is laid out the same in Live Preview and Reading View.

## 2026-12-22: The README is a homepage; the reference moves to a user guide (CCP-44)

- The owner asked for a README as polished as Patchwork's and Plumage's: pictures, and written to show what the plugin offers. It was one reference page of about 230 lines with no pictures.
- **Three documents instead of one.** `README.md` is the homepage: hero, pitch, a tour with a picture per feature, quick start. `docs/user/Guide.md` is the full reference. `docs/boundary.md` holds what was written for contributors (what the plugin owns, the layout, how the safety rules are kept). This replaces the 2026-12-13 decision that the README is both boundary document and user guide. Nothing was dropped: each statement of the old README is in one of the three.
- **The README reuses the five listing pictures**, as Plumage's does, with the first as its hero, so the directory page and the README tell one story and there is one set to retake. Six new captures cover what the listing does not show: several notes at once, inserting a block, the class check, the first-use question and the visibility rules.
- **Captures the documents use are kept in git**, in `docs/media/guide/`; the listing's raw captures stay ignored. The capture script copies the shared ones across.
- **The heading "What Obsidian's serializer may change" stays in the README**, as a summary that links to the guide's full list, because the released plugin's confirmation for several notes links to that anchor.
- Not decided here: a "New in" paragraph (nothing new since the first release), a GIF, and the wording of the pitch, which is proposed until the owner reads it.

## 2026-12-22: The directory listing (CCP-41, approved by the owner)

- **Icon `file-sliders` on blue.** The Style button's `swatch-book` was proposed first; the owner asked for something else, such as a note, because Minimal Theme Settings has it. The reasons and the icons not chosen are in `docs/listing.md`, with the texts and the pictures.
- **The pictures share the theme's slide base** (`deck.css`, `deck.js` and fonts, read from the Composure repository beside this one) rather than a copy, so the two listings keep one look. The cost: they can only be rendered with both checked out. The raw captures are not kept in git, as in the theme.
- **Menus stand out by dimming what is round them** (the owner's idea), in the first three pictures: 17% over a light note, 38% over a dark one. Stronger dimming made the notes look dull. Not in the settings and Properties pictures, where the whole panel is the subject; lighting the rows the plugin hides drew the eye to the clutter.
- Captured with Patchwork off, so that the image's button bar shows only Obsidian's and this plugin's buttons.
- `manifest.json` is unchanged: its description is part of the released 1.0.0.

## 2026-12-22: Fewer warnings in the directory's scan (CCP-40)

- The owner ran the community directory's scan after CCP-4. It is stricter than the lint's recommended rules. Every finding is fixed but one.
- **Left in place:** the settings page does not use Obsidian 1.13's declared settings (`getSettingDefinitions`). Its folding groups and its order are the owner's design (CCP-35), and the owner accepted this warning on 2026-12-22 (CCP-4). The related recommendation, that `display()` is deprecated, was about the page calling it to draw itself again; it now calls its own method, and `display()` stays as the entry point older Obsidian versions need.
- **CSS:** `:has()` is replaced by a class the plugin puts on the block or bar that holds its button, and `!important` on the panel's backdrop by a transparent background. The generated rules for hiding empty properties (`src/core/properties.ts`) still use `:has()`: whether a value is empty shows only in Obsidian's own elements. The scan does not report them.
- **CodeMirror** is listed under `devDependencies`, at the versions Obsidian's package asks for. Obsidian provides it when the plugin runs, so it is not bundled.
- `npm run lint` now turns on the rules the scan was seen to add, and reports what the scan reported on the earlier source.

## 2026-12-22: Checked against Obsidian's submission guidelines (CCP-4)

Read on 2026-12-22 from `obsidianmd/obsidian-developer-docs`: Plugin guidelines, Submission requirements for plugins, Developer policies, Manifest, Submit your plugin. Lint: `eslint-plugin-obsidianmd` 0.6, recommended rules, `npm run lint`.

| Point | Result |
| --- | --- |
| Lint | 25 errors and 11 warnings found; now no errors and one warning, accepted: the settings page does not use Obsidian 1.13's declared settings (owner, CCP-35) |
| `<style>` elements | Fixed. Static CSS is in `styles.css`, now a release file. The Properties rules depend on settings, so each window adopts a constructed stylesheet |
| APIs newer than `minAppVersion` | Fixed. `Modal.setTitle` (1.5.1) replaced by `titleEl`. The file explorer's menu for several notes (1.4.10) is behind `requireApiVersion` |
| Pop-out windows | Fixed. The Properties rules and Show all follow every window with a note |
| Global `app`, `innerHTML`, default hotkeys, sample code, `Vault.modify`, `workspace.activeLeaf` | None used |
| Console | One warning, only if drawing the block buttons fails |
| Clean unload | Checked in the app: no buttons, stylesheets or body classes left, in the main window or a pop-out |
| Commands | Conditional ones use check callbacks; no id contains the plugin's id |
| UI text | Sentence case; headings use `setHeading` and none says "settings". The first group has a heading ("Essentials"), against the advice to leave general settings without one, because every group folds (owner, CCP-35) |
| Manifest | Id lowercase with hyphens, without `obsidian` or a `plugin` ending; id and name not in the directory's list; no `fundingUrl` |
| Description | 172 characters, starts with an action, ends with a period, no special characters |
| README and licence | README says what the plugin is for and how to use it; MIT `LICENSE` |
| Policies | No network, telemetry, ads, accounts, payment or files outside the vault; `main.js` is minified but not obfuscated, built from this public source, and bundles nobody else's code |
| `isDesktopOnly: false` | Right: no Node.js or Electron API and no lookbehind in a regular expression. Not tried on a real phone (CCP-39) |
| `minAppVersion: 1.4.4` | Right by the lint rules, with the one guarded exception. Not run on 1.4.4 |

- Non-public parts of Obsidian, to mention to the reviewers: the Properties editor's `setCollapse`, the hover bar `div.embed-actions`, and `vault.getConfig` for the active theme and Show inline title. Each is checked for first, and the plugin works without it.
- The directory's own scan runs only on submission and may be stricter than the lint, about a guarded API in particular.

## 2026-12-22: The first-use question, and doing nothing under another theme (CCP-30)

- **Asked once.** Closing the question counts as having been asked (`titleAsked` in `data.json`) and keeps the theme's default. Someone who has already changed Page title is not asked. Turning the plugin off with the question open closes it unanswered, so it is asked next time.
- **Only when the plugin loads**, not when Composure becomes the active theme later in a session: a dialog while someone is trying themes out would be in the way. They are asked at the next start.
- **Inert under another theme.** Obsidian's public API has no way for a plugin to turn itself off, so it stays loaded and switches everything off: header and block buttons, menu items, commands, the Properties folding and rules. Before this only the theme settings were taken off. It follows the active theme through `css-change`, so nothing needs a restart. The settings page stays, and says why nothing happens.
- The notice is shown at every load under another theme, not once: a plugin that is on and does nothing should say so.
- The dialog mentions Obsidian's Show inline title when that is off, because the file name is then not shown at all; it does not change it.

## 2026-12-22: Checking a note's Composure classes (CCP-19)

- **The old `cssclass` property.** The ticket left open whether the plugin moves its values or only reports them. It moves them, but only the Composure classes, only when that fix is applied, and other classes there stay. This is the one exception to "the plugin never changes another property". Moving everything would have switched on unrelated classes the person may have forgotten.
- **A fix never changes the look by surprise.** If the note already has a class of the family, a misspelt or legacy second one is removed, not corrected: correcting `composure-portfolo` beside `composure-editorial` would have turned an Editorial note into Portfolio.
- **What counts as a near miss.** One edit, or two when the class's last word has eight letters or more, and only when exactly one class is that close; plus a short list of names taken from the menus' labels. Two edits in a short word reach other real words (`composure-mine` is two from `composure-wide`). A test checks that none of the theme's vault-wide classes is taken for a misspelt note class.
- **One panel, one write.** Every fix has a switch, on at first, and Apply makes them in one write. The note is checked again at that moment, and a fix it no longer needs, or that would now be different, is left out.
- Several classes in one text value are listed too, though the ticket did not name them: Obsidian applies none of them, so "nothing to fix" would have been wrong.
- The three writers of properties now share one function in `src/ui/write.ts`, so the rules about deleted notes, no-ops and unreadable YAML are in one place.

## 2026-12-21: Visibility rules in order, with `*` (CCP-37)

- Owner (2026-12-21): a rule's name may use `*` for any characters; regular expressions were set aside as too hard for most people. Rules are a list in the order the person chooses and the first that matches a property decides it, so a specific rule sits above a broader one.
- Reordered with Move up and Move down buttons, not dragging (owner, 2026-12-21): buttons work from the keyboard and on phones, and need no Obsidian API newer than 1.4.4.
- The rules stay a generated stylesheet keyed on each row's `data-property-key`, so nothing watches or rewrites the Properties DOM. CSS attribute selectors can match a whole name, a start, an end, a start with an end, and a part anywhere, without regard to case. So a name may use `*` once, or at both ends; other patterns (`a*b*c`) would need matching in the plugin and are refused with a reason when added. A start and end that share letters where they meet (`ab*ba`) are refused too, because CSS would also match the shorter `aba`. First match wins by excluding, in each rule's selector, the patterns of every rule above it.
- Saved rules were an object of name to rule; it is read as a list in its saved order (the order JavaScript keeps for string keys), so an upgrade changes nothing visible. The next save writes the list.
- Found while testing: an Add button handler that returned the settings row froze Obsidian 1.15.1's settings window at full CPU. Click handlers on the page now return nothing.

## 2026-12-21: Boxed callout, the opposite of Bare (CCP-36)

- The theme's `boxed` option (theme COM-113) keeps one callout in the tinted box in an Editorial note, whose callouts are otherwise bare. The style button, the editor menu and "Style this block…" offer **Boxed callout** beside **Bare callout**.
- Offered in every note style (owner, 2026-12-21), as Bare is: the menu is the same in every note, and a boxed callout stays boxed if the note later becomes Editorial. In the other styles it changes nothing visible.
- Bare and Boxed are opposite layouts, so turning one on removes the other in the same edit (one undo step). A header typed with both shows both ticked; the theme draws it bare.

## 2026-12-21: A calmer settings page in five groups (CCP-35)

- Owner (2026-12-21), after arranging every setting on an interactive page and trying three designs: five groups in this order. **Essentials** (Page title, Properties display, Light palette, Dark palette) is open when the page opens; **Properties** (the plugin's Folded on open, Default visibility, Visibility rules), **Page elements**, **Fonts and text** and **Colours** start folded. The theme's groups and their order come from its settings contract (theme COM-113); the plugin adds Properties after the first. Reason: the settings most people change sit together and are visible at once; the rest are one click away and named on each folded heading, so nothing is hidden without a sign of it.
- Renamed (owner): "Fold properties when a note opens" is **Folded on open**, "Other properties" **Default visibility**, "Rules for single properties" **Visibility rules**, now a sub-heading inside Properties.
- Removed (owner): **Show a style button on callouts and images**. Block options are what the plugin is for; someone who does not want them turns the plugin off. The buttons always show; a `blockButtons` value saved earlier is ignored and dropped at the next save. The per-style widths and the other theme overrides went with theme COM-113, so a note style's default width is now fixed (Technical Wider, the others Standard) and the plugin no longer reads it from `body`.
- Folding is built from plain heading rows, as before, so `minAppVersion` stays 1.4.4 (owner, 2026-12-21). Obsidian 1.13's declared settings pages would have put the settings in Settings search and given drag-to-reorder lists; the owner does not need either. A heading is a button: click, Enter or Space folds and unfolds it, `aria-expanded` says which. Which groups are open is kept while the plugin runs, not saved.
- Defaults are marked in each menu ("Slate (default)"; "Source Serif 4 (built in, default)"; no mark where the label already says default), and a changed theme setting shows a button that restores its default (owner asked for defaults to be clearer). After a change the page is drawn again and keyboard focus goes back to the same control.
- Checked in Obsidian 1.15.1 (macOS): at the Settings window's default 900×700 every group heading is visible without scrolling, with Essentials open.

## 2026-12-21: `main` is protected (CCP-5)

- The owner ended the deferral of 2026-12-13. The repository has the ruleset "Protect main", a copy of Composure's with no differences: changes only through a pull request, with review threads resolved; the CI check `test` from GitHub Actions must pass; no force-pushes and no deletion; nobody can bypass it, the owner included.
- No approving review is required, as in Composure: the owner is the only maintainer and GitHub does not let people approve their own pull requests.
- Tested by adding a throwaway branch to the rules for a moment, never by pushing to `main`: a direct push, a force-push and a deletion were each refused.

## 2026-12-21: Inserting the theme's blocks (CCP-20)

- Moved into the first release: the owner wants it to cover nearly every theme feature, and a credited quotation and a captioned image were the ones the plugin did not reach.
- **Writing.** Insertions use the note-text write path of CCP-16: one editor transaction, only on an explicit choice, in `src/ui/blocks.ts`. The place, the Markdown and the cursor are planned in `src/core/insert.ts`.
- **Where.** At the cursor, set apart by blank lines. A paragraph is split at the cursor, because that is where the person asked for it; a heading or list item is not, because half of it would lose its marker. Nothing is offered inside properties, fenced code, tables, quotations and callouts. Nesting a callout in a callout is left to typing.
- **The credit** has the placeholder "Source", selected when the quotation is already there. An empty list item would show a stray dash if it were forgotten; the word shows what is missing.
- **Image path.** `<img src>` takes the path from the top of the vault. In Obsidian 1.15.1 that loads from a note in a nested folder, in Reading View, Live Preview and PDF export, with spaces, accents and brackets left readable. Only `%`, `#` and `?` are percent-encoded and HTML's own characters escaped; encoding everything broke a name containing `&`.
- **Menu label.** "Insert Composure block", not "Insert" as the ticket had it, because Obsidian's editor menu already has an Insert submenu.

## 2026-12-21: "Printed manual" is now "Bare callout" (CCP-34)

- Composure COM-111 renames the look after the word already typed in the note (`> [!tip|bare]`), makes it Editorial's default, and turns the "Printed-manual callouts" toggle into the choice Callout layout: Note style default, Boxed, Bare. The settings page needed no code change, because it is built from the contract. The block option's label changes; the word it writes, `bare`, does not.
- Nothing has been released, so a stored `composure-callouts-manual` is dropped as an unknown setting and not migrated.
- The block option stays on offer in Editorial notes, where callouts are already bare, because there it still drops the title.

## 2026-12-20: The style menu and settings follow the theme's new note styles (CCP-31)

- Composure COM-91 to COM-97 make a note with no style class the Everyday note style, remove the Default note style setting, and add Everyday width, Serif font, a Rule above heading treatment, a renamed table alignment default and a Properties display setting with two note classes. The contract copy was first pinned to `4516381` on the unmerged theme branch `COM-97-properties-strip`; once the theme pull requests merged, the pin moved to `9caec71` on the theme's `main`, whose contract is identical to the copy. The contract version stays 1, so the settings page needed no code change: every new setting and option comes from the contract.
- **Everyday is a choice, not a default.** It is the first item of the style menu, the file menu, the several-notes menu and the commands ("Set note style: Everyday", id `use-everyday`), and choosing it removes the style class, as the old "Use default note style" did; that command and its id `use-default` are gone (nothing was released). A family choice whose class is `null` means "remove the family's classes", so Everyday needs no special path in planning or writing. A note with no style class shows Everyday ticked, and the tooltip reads "Style: Everyday" without "(default)", because it is the note's own state, not a vault default. The width a note without a width class follows now falls back to Everyday's (Everyday width setting, Standard by default) instead of the Default note style.
- **The stored Default note style is ignored.** Unknown setting ids were always dropped when settings load (`normalizeThemeValues`), so a stored `composure-default` no longer reaches `body` and disappears at the next save; no other migration is needed. Checked in the app with a stored value: `body` gets no `composure-default-*` class.
- **Width default.** The width menu never had a "Use default" item and still has none: it ticks the width in effect. The command is renamed "Use the note style's default width" (id unchanged, `use-width-default`) and its notice reads "Width: the note style's default (Wider)", because Standard is not one measure any more (Editorial 680px and Portfolio 580px, narrower than Everyday's and Technical's; the theme owns the numbers, and the plugin names none).
- **Properties layout per note** is a third family beside style and width: Vault setting (no class), List (`composure-properties-list`), Strip (`composure-properties-strip`), mutually exclusive, Strip winning a conflict as in the theme's CSS. It sits in the Style button's menu under a Properties label, between the note styles and Tables and embeds…, and has three commands ("Set Properties layout: …", ids `use-properties-vault`, `-list`, `-strip`). Not in the file menu, the several-notes menu or "Choose note style and width…", to keep them about style and width. Writes go through `writeChoice` as for the other families.
- **Notices** name the family on a no-op too ("Style already Technical; nothing changed", "Properties already Strip; nothing changed"), since "Already Strip" read oddly.
- **Settings page headings.** The contract now has a Properties section (Properties display), so the plugin's own Properties group is renamed "Folding and hiding properties", to avoid two headings called Properties.
- **Unchanged.** The panel's "Centred" switch is the note class `composure-table-center`, which still centres in every style, so its label stays; the vault setting's option relabelled "Note style default" comes from the contract. Fold on open, Show all and the per-property rules need no change for the strip: checked in Obsidian 1.15.1 with the strip folded (Always shown rows flow on the folded line), open, and with Show all. Show all does not bring `cssclasses` into the strip, which the theme leaves out deliberately (coordinator's decision); it is visible in the List layout and in Source mode.

## 2026-12-20: Fold Properties after Obsidian loads the note, not on the open event (CCP-29)

- Bug: with "Fold properties when a note opens" on, notes opened in a new tab (and others, depending on timing) showed Properties unfolded. The plugin folded on `file-open` plus `setTimeout(0)`, but Obsidian 1.15.1 loads the file after that event, and `MarkdownView.setViewData(data, clear = true)` then sets the fold back from the note's saved fold (`foldManager`). Traced in the test vault: the plugin's fold at about 24 ms, Obsidian's unfold at about 33 ms.
- Fix: the plugin wraps `MarkdownView.prototype.setViewData` (public API) and folds right after Obsidian's own call when `clear` is true, which is only when a note is loaded into the view, not when its text changes. Notes already open when the plugin loads are folded once. The wrapper is removed on unload; if another plugin has wrapped the method since, ours stays as a pass-through instead of dropping theirs. This replaces the per-view "last file" tracking.
- Considered: retrying the fold after a delay or until the view's data is loaded (still a race, and polling is ruled out); wrapping each view's instance (more bookkeeping for the same hook). The README's "no patched Obsidian internals" line now names this one wrapped public method.

## 2026-12-20: Worked on from the Composure Claude environment; this board stays (CCP-28)

- Owner: the theme and the plugin often change together, so they share one Claude environment. Composure is the main folder and this repository is added beside it. The repositories stay separate, because each needs its own `manifest.json` at the root. The CCP board stays separate from COM, to keep its history and the work apart. The full entry is in the Composure repository's `docs/dev/decisions.md` (COM-89).
- Claude does not load instructions from an added folder, so Composure's `AGENTS.md` sends the session to this repository's `AGENTS.md` and facts. The section "From a Composure session" there says what changes for the board and git.

## 2026-12-19: The width a note follows comes from its note style (CCP-27)

- Composure COM-88 replaced the vault-wide Default width with one setting per note style (Technical width, default Wider; Editorial and Portfolio width, default Standard). The contract copy is re-pinned to the COM-88 merge, `6eba6e2` (Composure PR #77); the contract version is unchanged, so the settings page needed no code change.
- For a note without a width class the width menu, the Width button's tooltip, the commands' notices and "(default)" name the default width of the note's effective style: its own style class (the theme's priority when there are several), otherwise the Default note style; when its `cssclasses` can't be read, the Default note style. This matches what the theme draws, checked against the editor's measured width in the test vault.
- The defaults readers now take the note, since the default width differs per note. Writes still never depend on them.
- When Composure is not the active theme the theme's own per-style defaults are used (Technical Wider), as the default note style already falls back to Editorial.
- A stored value for the old `composure-default-width` id is dropped when settings load (unknown ids always were) and disappears at the next save; nothing was released, so there is no migration.
- Button tooltips are refreshed after a theme setting changes and on `css-change`, since a changed default can change "(default)" wording.

## 2026-12-17: The theme's settings move to the plugin's settings page; the contract is a pinned copy (CCP-25)

- Owner (2026-12-17, Composure COM-82): every Composure theme setting moves from the archived Style Settings plugin to this plugin's settings page, under Obsidian's section headings, beside the plugin's settings. The mechanism is unchanged, so the theme needs no change: a class setting puts its class on `body`; a variable setting writes its `--composure-user-*` variable on `body`; link colour has a light and a dark value. Nothing was released, so nothing is migrated.
- **The contract is a copy, pinned to a theme commit.** The theme has no release tag yet. `src/core/settings-contract.json` is the theme's `settings-contract.json`, byte for byte, and `settings-contract.pin.json` names the commit (`d2faf14`, Composure PR #73, COM-83). esbuild bundles the copy, so the build needs neither network nor a theme checkout, and the plugin never fetches the contract at run time. `test/contract-pin.test.ts` compares the copy with the theme at that commit: CI checks the theme out at the pinned commit and requires the check; locally it uses `COMPOSURE_THEME_DIR` or `../Composure`, and skips without one. Considered: reading the contract from a sibling theme checkout at build time (the build would depend on another repository's working tree); pinning a git submodule (more machinery for one file). Re-pin to the merged commit, and later to the theme's release tag, as the theme changes.
- The page is built from the contract: every setting, in contract order, under its section title, with the contract's description. `parseContract` refuses, when the plugin loads and in the tests, a contract version or kind it does not know, a default that is not an option, and a class or variable outside Composure's names. The default style and width menus are checked against the contract's classes.
- **Applied only when changed, only by the plugin's own names.** Only settings changed from their default are stored (`data.json`, `theme`, by setting id), so at a default nothing is put on `body`. The plugin remembers what it applied in each window and changes only that, so it never removes a class it did not add.
- **Only while Composure is the active theme.** Read from `app.vault.getConfig("cssTheme")`, which is not in the public typings, behind a check; without it, from the theme's `--composure-paper` variable, as the menus already do. `css-change` fires for a change of theme and of light or dark mode, and the plugin re-applies then. Unloading removes everything.
- **Every window.** Pop-out note windows are added on `window-open`. Obsidian 1.15 opens Settings in its own window and copies `body` into it when it opens, so the settings tab adds its window too, and a change shows there at once.
- **Plain heading rows, `minAppVersion` stays 1.4.4.** Owner (2026-12-17): keep `minAppVersion` at `1.4.4` and draw each section as a `Setting.setHeading()` row followed by its settings, rather than raise it to `1.11.0` for `SettingGroup` (one card per section with dividers). The owner compared both in Obsidian 1.15.1 first; there, each setting under a plain heading is drawn as its own card. The directory's scan counts any API newer than `minAppVersion` as an error even behind a version check, so the plugin does not use `SettingGroup` at all. The declarative `getSettingDefinitions` (1.13) is out for the same reason.
- The plugin's own "Callouts and images" heading is now "Style buttons", so the page has no second callouts heading beside the theme's Callouts group.
- The descriptions are the contract's, unchanged; shorter one-line wording is proposed on CCP-25 for the theme's contract (the plugin does not edit it).

## 2026-12-17: Actions v7 in CI and release, one change for both Dependabot PRs (CCP-24)

- Dependabot's PRs #2 (setup-node) and #3 (checkout) bump only `ci.yml` and edit adjacent lines, so they conflict once one is merged; one change moves both actions to v7 in `ci.yml` and `release.yml`, so the release build runs the same actions as CI.
- Reviewed v4 to v7: Node 24 runtime (runner 2.327.1 or later; GitHub-hosted is), setup-node's automatic caching (we set `cache: npm` and have no `packageManager`), checkout's separate credentials file (`release.yml` keeps `persist-credentials: false`) and its block on fork checkouts in `pull_request_target`/`workflow_run` (not used). No input changes needed.
- Based on `main`, not stacked on CCP-23: it touches only workflows and does not depend on unmerged work.

## 2026-12-17: Nested callouts keep their styling, but options belong to top-level callouts (CCP-23)

- Owner (2026-12-17): a callout inside another keeps the theme's ordinary nested styling (a little room, colours that do not double up).
- Featured quote is a display piece, like a hero image, so it is offered only on a callout that is not inside another. On a nested quote callout the item is greyed with the reason; one already featured can still be turned off. The theme is to ignore `feature` on a nested callout (Composure COM-80).
- Printed manual stays offered on a nested callout (from the editor menu and the command): a printed-manual note inside a box is plausible, and the vault-wide "all callouts as printed manual" setting already styles nested ones that way.
- Hover buttons only on top-level callouts. That drops the button inside a callout, which sat just under the outer one, and the bar the plugin had to make for it.
- A quote callout inside a plain blockquote (no callout around it) counts as top level.

## 2026-12-16: A style button on callouts and images, in Live Preview only (CCP-23)

- Owner (2026-12-16): a swatch-book button on each callout and image opens the block's options, so they are visible and need no right-click; drawn callouts in Live Preview cannot be right-clicked into (Obsidian's own menu).
- Owner (2026-12-16): Live Preview only. Reading View is for reading, not changing the note; a trial there also showed that edits through the view's editor are neither saved nor redrawn in Reading View, so it would have needed a third write path.
- The button goes in Obsidian's hover bar on the block (`div.embed-actions`), where its "Edit this block" button and Patchwork's buttons are, so it shows and hides with them; the bar is not public API, so it is guarded and made with the same classes where missing, as Patchwork does. Choosing uses the CCP-16 write path: one editor transaction, re-planned from the text when pressed.
- A setting turns the buttons off (a body class hides them). On phones they are always shown, as Obsidian shows its own.

## 2026-12-16: The Style button uses the swatch-book icon (CCP-22)

- Owner (2026-12-16): the Style button uses Lucide's `swatch-book`, the icon of Composure and of this plugin, in place of `palette`, which reads as a colour picker.
## 2026-12-16: Block options write to the note's text (CCP-16)

- Owner (2026-12-16): a second write path, for options typed into a note's text: `bare` and `feature` in a callout header, `hero` as an image's alt text. Only for the block under the cursor, only on an explicit choice, as one editor transaction (one undo step), and nothing when the block already has the chosen state. Properties still go only through `processFrontMatter`.
- The edit is planned in `src/core/blocks.ts` from the text and the cursor offset and touches only the callout header's brackets or the image's alt text. Turning a word on appends it after the other option words; turning it off removes it (without regard to case, as the theme matches it) and the pipe when nothing is left, so on and off again gives back the original text.
- Nested callouts: the innermost callout whose quoted lines contain the cursor. An image embed inside a callout offers both, the image first.
- Hero and a size: Obsidian reads `![[img|hero|300]]` as alt "hero" with width 300, and the theme's hero rule excludes an image with a width, so both cannot be kept and work. Owner (2026-12-16): choosing Hero is choosing a new width, so it replaces the size; Undo brings it back. Turning Hero off removes only `hero` (a size typed beside it stays).
- Hero and alt text: alt text is the person's words and the owner's answer covered the size only, so an image with alt text other than `hero` is not offered Hero (greyed, "Remove the alt text first").
- In Live Preview a drawn callout's right-click menu is Obsidian's own and has no event for plugins; a drawn image's menu fires `file-menu` with source `link-context-menu`, and the plugin maps the right-clicked element to the text with CodeMirror's `EditorView.findFromDOM` and `posAtDOM`, as Patchwork does. In Source mode one right-click fires both events, so each option is added to a menu once.

## 2026-12-16: Several notes at once, after a confirmation (CCP-18)

- Choosing a style or width for several selected notes is still an explicit choice, so it fits the rule that the plugin never edits notes on its own; it is not a migration tool. A confirmation with counts comes first, and each note is written separately through `src/ui/write.ts`, one after another, so a failure is counted and does not stop the rest.
- "Apply folder rules" is left out until folder rules exist (CCP-17).

## 2026-12-16: The note is the panel's preview (CCP-15)

- Owner (2026-12-16): the tables and embeds panel previews on the open note by adding and removing classes on its view (`.markdown-source-view` and `.markdown-preview-view`, where Obsidian puts `cssclasses`); nothing is written until Done, which writes once. Writing on each switch would rewrite the file each time, change its modification time even when cancelled and risk sync conflicts.
- The panel is an Obsidian `Modal` with a transparent backdrop, docked at the right edge, so the note is neither covered nor dimmed; on phones it is a bottom sheet at most half the screen high. Clicking outside closes it like Cancel, which is Obsidian's modal behaviour and the safe default.
- Turning a class on appends it once; turning it off removes every copy. A note with no net change is not written. The panel's CSS is added only while it is open.

## 2026-12-16: Style and Width buttons, no "Use default" in menus (CCP-14)

- Owner (2026-12-16): two header buttons, Style and Width, each with its own menu, replace the single Presentation button; icons over hotkeys. Icons from Obsidian's bundled Lucide set: `palette` (Style) and `unfold-horizontal` (Width). Patchwork adds no header button; it uses `move-horizontal` in its own menus, so that icon is avoided.
- Owner (2026-12-16): the menus have no "Use default" item. Each ticks the choice in effect: the note's class, or the vault default (the theme's Style Settings default, otherwise Editorial and Standard). Choosing writes that class even when it equals the default. The "Use default" commands stay as the way to remove a class.
- The vault default is now always known: without the theme it is Editorial and Standard, so notices and tooltips always name it.
- COM-53: user-facing text says "note style" or "Style", never "presentation"; command ids and class names are unchanged, and the code keeps the `PRESENTATION` identifier.
- "Tables and embeds…" is left out of the Style menu until the panel (CCP-15) exists. The width breakout item waits for the theme's COM-46.

## 2026-12-16: Release workflow and betas (CCP-2)

- A pushed version tag publishes the GitHub release; the tag must equal `manifest.json` and `package.json` at the tagged commit, as Obsidian's directory requires. Release notes are the version's own `CHANGELOG.md` section, so a release cannot go out without one.
- Pre-releases (`1.0.0-beta.1`) are published as GitHub pre-releases, not latest, for BRAT. They get their own changelog section, are not added to `versions.json` (it maps released versions for Obsidian's compatibility fallback, which should never offer a beta), and are tagged on a release branch whose version bump is not merged to `main`, because the directory reads the version from `manifest.json` at `main`.
- No `manifest-beta.json`: BRAT ignores it since 1.1.0 and reads the manifest from the release assets.
- The workflow uses only the built-in token, with `contents: write` on the publishing job and read elsewhere.

## 2026-12-16: Released independently of the theme (CCP-21)

- Owner clarification: "the theme is released first and the plugin after" (COM-32, 2026-12-12) meant the theme's 1.0.0 is not blocked by the plugin, not that the plugin must wait for it. The two are released independently. The entry below that says "first release `1.0.0` after the theme's 1.0.0" is read in this light.
- If the plugin ships before the theme, the theme's class names (presentations, widths, table styles, seamless embeds) and its Style Settings default classes count as final from the plugin's release, since the plugin writes and reads them.
- Plugin 1.0 scope (owner, 2026-12-16): Style and Width header buttons (CCP-14), the tables and embeds panel (CCP-15) and block options from the editor menu (CCP-16), plus the release tickets.

## 2026-12-13: Foundation after the split (CCP-1)

- Documentation stays small: `README.md` is the boundary document and user guide, `CONTRIBUTING.md` the contributor notes, `CHANGELOG.md` the user-facing history and this file the decision log. Product intent stays in the Composure repository's `docs/dev/specs/`; it is not copied here.
- Implementation plans for complex changes go in `docs/plans/<ticket-id>-<slug>.md` and are deleted when the ticket closes.
- Dependabot opens pull requests for npm development dependencies and GitHub Actions, at most three at a time, weekly.
- Repository settings (owner, 2026-12-13): delete branch on merge, Dependabot alerts and Dependabot security updates are on; issues stay on, as the repository is public and may take outside bug reports. Branch protection is CCP-5, deferred by the owner.

## 2026-12-13: Flashheart project key CCP (CCP-1)

- Work on this repository is tracked on the Flashheart board, project Composure Companion, key `CCP`. Earlier work stays on the Composure board (`COM`). The first-release tickets (CCP-2 to CCP-4) form the `first-release` workstream.

## 2026-12-13: Own repository, split with history (COM-39)

- The plugin left the Composure repository's `plugin/` folder for `rztaylor/composure-companion`, with its history (`git filter-repo --subdirectory-filter plugin`), because Obsidian's directory reads a plugin's `manifest.json` from the root of its repository. The theme never depends on the plugin.
- Fixed before the move and unchanged by it: id `composure-companion`, name "Composure Companion", first release `1.0.0` after the theme's 1.0.0, `minAppVersion` `1.4.4`, tested on Obsidian 1.15.1 on macOS only.
- `npm run vault` installs into a Composure checkout beside this one (`../Composure/composure-test-vault`), or the folder in `COMPOSURE_VAULT`.
