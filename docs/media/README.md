# Media

Pictures of Composure Companion for the README, the user guide and the community directory listing. All are real captures of the plugin in Obsidian, in the Composure test vault with the Composure theme; only the words and frames of the listing pictures are drawn. Their licence is in [LICENSE.md](LICENSE.md).

## How they are made

With the Composure repository checked out beside this one and its test vault open in Obsidian (macOS):

```bash
node scripts/capture-listing.mjs          # every capture; add part of a name to take only those
node scripts/render-listing.mjs           # the five listing pictures, from the captures
```

- **Captures** are taken at two pixels per point through Obsidian's own window, with Obsidian's menus (not the system's), Patchwork off and the status bar hidden. The script puts the window, mode, sidebars, settings and notes back as they were. Nothing is chosen in a menu or applied in a dialog, so no note is written; the two notes it makes are deleted again.
- **`listing/captures/`** is not kept in git. The captures the README or the guide also use are copied into `guide/`, which is.
- **Files** are JPEG at quality 84.

## Listing pictures

In `listing/`, 1200 × 800. What each shows, and the listing's texts, are in [`../listing.md`](../listing.md). The README uses all five: `01-features.jpg` as its hero, the others in its tour.

## Guide pictures

In `guide/`. Obsidian 1.15.1 on macOS, plugin 1.0.1, Composure theme with its default settings; the Style and Width menu pictures are from 1.16.2 and the build of CCP-59, the Note options pictures from 1.16.2 and the build of CCP-60.

| File | Shows | Note and view | Mode | Used in |
|---|---|---|---|---|
| `style-menu-light.jpg` | The Style menu, Editorial ticked | A slower road to Trinidad, Reading View | Light | Guide |
| `width-menu-dark.jpg` | The Width menu, Wider ticked | Release checklist, Reading View | Dark | Guide |
| `guide-several-dark-menu.jpg` | Five notes selected in the file list and their right-click menu, ending in Style and Width | Release checklist behind, Reading View | Dark | README, guide |
| `guide-several-dark-confirm.jpg` | The confirmation "Set 4 notes to Technical? 1 already is." (cancelled afterwards) | The same | Dark | Guide |
| `tables-dark.jpg`, `tables-light.jpg` | The Note options panel with Row numbers and Stripes on, previewed on the note (cancelled afterwards) | Four days to Machu Picchu, Reading View | Dark (README), light (guide) | README, guide |
| `block-quote-light.jpg` | The block button's menu on a quotation: Featured quote | A slower road to Trinidad, Live Preview | Light | Guide |
| `guide-insert-light.jpg` | The editor's right-click menu, ending in Insert Composure block | A slower road to Trinidad, Live Preview | Light | README, guide |
| `guide-check-light.jpg` | The class check listing three classes that do nothing (cancelled afterwards) | Harbour walk, a note made for the picture and deleted; Reading View | Light | README, guide |
| `guide-title-question-light.jpg` | The first-use question. The plugin's saved settings are put aside for it and put back | A slower road to Trinidad, Reading View | Light | Guide |
| `settings-light.jpg` | The settings page, Essentials open | Settings window | Light | Guide |
| `guide-rules-light.jpg` | The settings page's Properties group, unfolded, without the list of settings pages | Settings window, cropped | Light | Guide |
| `props-folded-light.jpg` | Properties folded to one line, with Show all | Lisbon in March, a note made for the picture and deleted; Reading View | Light | Guide |

Not shown: Windows, Linux and phones, where the plugin has not been tried on real devices; other themes, under which the plugin does nothing.
