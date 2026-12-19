# CCP-27: the width a note follows comes from its note style

Plan for the change (deleted when the ticket closes; lasting decisions go to `docs/decisions.md`).

1. Copy the theme's `settings-contract.json` at Composure `6eba6e2` (PR #77, COM-88 merge) and re-pin. The contract version is unchanged; the settings page is built from the contract, so it shows Technical, Editorial and Portfolio width with no page code changes. A stored `composure-default-width` value is dropped by `normalizeThemeValues` (unknown id).
2. Core (`src/core/presets.ts`, `src/core/menu.ts`): `WIDTH_DEFAULT` maps each note style to the theme's default width (Technical Wider, Editorial and Portfolio Standard). `widthDefaultFrom(bodyClasses, themeActive, preset)` reads `composure-width-<preset>-<width>`; `noteWidthDefault(bodyClasses, themeActive, rawCssClasses)` works out the note's effective style (its class, else the default note style) first.
3. UI (`src/ui/env.ts`, `src/main.ts`): the default readers take the note (`(file) => K`), so the width menu, tooltip, commands and notices use that note's default width. No write path changes.
4. Tests in `test/width.test.ts` and `test/themeSettings.test.ts`; check in the test vault with screenshots; README, CHANGELOG, decision.
