# Community listing

Text, icon and pictures for Composure Companion's entry in Obsidian's community directory (CCP-41). Status: **proposed**, waiting for the owner's approval. Written to sit beside the theme's listing (`docs/listing.md` in the Composure repository). Plain text, ready to paste; the counts include spaces. The long description field shows no paragraph breaks, so it is one continuous block.

## Icon and colour

Lucide `swatch-book` on the **blue** tile, both chosen in the form.

- The icon is the one on the plugin's own Style button and block buttons, so people meet it again in the app.
- Minimal Theme Settings, among the most popular plugins, has the same icon on the dark grey tile (seen 2026-12-22). So not dark grey: in search results the two would look like one plugin.
- Blue is close to Composure's link colour, and the white icon is clear on it. Purple is by far the commonest tile; the icon is faint on cyan, pink and yellow; red and orange suit neither the theme nor the job.

## Short description (185 characters)

Get the most from the Composure theme: pick each note's style and width from a menu, style callouts, quotes and images, change every theme setting on one page, and keep Properties tidy.

The `description` in `manifest.json`, which Obsidian's own plugin browser shows, stays as released in 1.0.0; it says the same in other words.

## Long description (914 characters)

Composure Companion is the easy way to use the Composure theme. Two buttons in every note's header set its style (Everyday, Technical, Editorial or Portfolio) and its width (Standard, Wider or Full width), with no class names to remember. Select several notes in the file list to set them all at once. As you edit, a button on each callout, quote and image makes it bare, boxed, featured or a hero. Give a note's tables row numbers, stripes or gridlines, and see them on the note before you save. One settings page holds the theme's palettes, fonts, text width, line spacing and colours. Properties open folded, with the empty ones hidden, and your own rules decide the rest. It needs the Composure theme, and does nothing under any other. Your notes stay plain Markdown: the plugin changes one only when you choose something, and all it writes is what you could type yourself. No network requests and no tracking.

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

The menus, panels and notes in them are captures of the released 1.0.0 in Obsidian 1.15.1 on macOS, in the Composure test vault; only the words and frames around them are drawn. To retake them after a change to the interface, with that vault open in Obsidian and the Composure repository beside this one: `node scripts/capture-listing.mjs`, then `node scripts/render-listing.mjs`.

## Mobile pictures

None. The plugin has not been tried on a real phone (CCP-39), and a listing picture cannot say that it comes from desktop emulation.

## Checked against the directory's limits (2026-12-22)

| Item | Limit | Actual |
|---|---|---|
| Short description | 200 characters | 185 |
| Long description | 1,000 characters | 914 |
| Desktop pictures | up to 5, 1200 × 800, JPEG, PNG or WebP, 5 MB each | 5, each 1200 × 800 JPEG, 128 to 226 KB |

The owner pastes the text, chooses the icon and uploads the pictures under **Edit listing** in the directory; nothing in the repository does that.
