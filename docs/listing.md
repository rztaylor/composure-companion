# Community listing

Text, icon and pictures for Composure Companion's entry in Obsidian's community directory (CCP-41). Status: **approved by the owner on 2026-12-22** for 1.0.0: icon, colour, texts, categories and pictures. The first three pictures are dimmed around their menus, at the owner's suggestion; the owner approved those versions the same day. **Published on 2026-12-22**; the owner reworded one phrase in each description on publishing, and the texts below are as published. Written to sit beside the theme's listing (`docs/listing.md` in the Composure repository). Plain text, ready to paste; the counts include spaces. The long description field shows no paragraph breaks, so it is one continuous block.

## Icon and colour

Lucide `file-sliders` on the **blue** tile, both chosen in the form (it takes only existing Lucide icons).

- A note with controls on it: what the plugin adds. It reads clearly at the search results' 20 px.
- First proposed: `swatch-book`, the icon of the plugin's own Style button. Dropped (owner, 2026-12-22) because Minimal Theme Settings, among the most popular plugins, has it, and so does Oxygen Theme Settings. The buttons in the app keep it.
- None of the plugins shown on the directory's Appearance and Theming pages, or among the first hundred or so most popular, had `file-sliders` (looked at 2026-12-22; not a search of the whole directory).
- Next best: `file-type`, a page with a letter T, which says fonts more than settings. Not chosen: `notebook-*` (close to Notebook Navigator's), `sticky-note` (Easy Keep View), `notepad-text`, `file-text` and `newspaper` (a note, but nothing about changing it), and the pen icons (writing).
- Blue is close to Composure's link colour, and the white icon is clear on it. Purple is by far the commonest tile; the icon is faint on cyan, pink and yellow.

## Short description (185 characters)

Get the most from the Composure theme. Pick each note's style and width from a menu, style callouts, quotes and images, change every theme setting on one page, and keep Properties tidy.

The `description` in `manifest.json`, which Obsidian's own plugin browser shows, stays as released; it says the same in other words.

## Long description (918 characters)

Composure Companion is the easy way to use the Composure theme. Two buttons in every note's header set its style (Everyday, Technical, Editorial or Portfolio) and its width (Standard, Wider or Full width), with no class names to remember. Select several notes in the file list to set them all at once. As you edit, a button on each callout, quote and image makes it bare, boxed, featured or a hero. Give a note's tables row numbers, stripes or gridlines, and see them on the note before you save. One settings page holds the theme's palettes, fonts, text width, line spacing and colours. Properties can open folded, with the empty ones hidden, and your own rules decide the rest. It needs the Composure theme, and does nothing under any other. Your notes stay plain Markdown: the plugin changes one only when you choose something, and all it writes is what you could type yourself. No network requests and no tracking.

## Categories

**Appearance** and **Theming**, the two that someone looking for a theme's settings plugin would open; Minimal Theme Settings is under both. It is also under Fonts, left out here because fonts are two settings among many. The form's full list is not public, so check the names there.

## Desktop pictures

Five, at 1200 × 800, in this order, from `docs/media/listing/`:

| File | Shows |
|---|---|
| `01-features.jpg` | What the plugin does, beside a wall of its menus and panels |
| `02-style-and-width.jpg` | The Style menu (light) and the Width menu (dark) |
| `03-blocks.jpg` | The block button's menu on an image (dark) and on a callout (light), in Live Preview |
| `04-settings.jpg` | The settings page, light and dark |
| `05-properties.jpg` | One note's Properties without the plugin and with it |

The menus, panels and notes in them are captures of the released 1.0.0 in Obsidian 1.15.1 on macOS (the Style and Width menus retaken for CCP-59 and the Note options panel for CCP-60, in 1.16.2), in the Composure test vault; only the words and frames around them are drawn, and, in the first three, a light dimming of everything but the menus and blocks the picture is about (`spot.js`). To retake them after a change to the interface, with that vault open in Obsidian and the Composure repository beside this one: `node scripts/capture-listing.mjs`, then `node scripts/render-listing.mjs`. Check the bright areas in `spot.js` against the new captures. The same script takes the user guide's pictures; `docs/media/README.md` lists them.

## Mobile pictures

None. The plugin has not been tried on a real phone (CCP-39), and a listing picture cannot say that it comes from desktop emulation.

## Checked against the directory's limits (2026-12-22)

| Item | Limit | Actual |
|---|---|---|
| Short description | 200 characters | 185 |
| Long description | 1,000 characters | 918 |
| Desktop pictures | up to 5, 1200 × 800, JPEG, PNG or WebP, 5 MB each | 5, each 1200 × 800 JPEG, 128 to 223 KB |

The owner pastes the text, chooses the icon and uploads the pictures under **Edit listing** in the directory; nothing in the repository does that.
