# Testing

- `npm ci`, then `npm test` (`node --test "test/**/*.test.ts"`, TypeScript run directly, Node 22.18+ or 24) and `npm run build` (`tsc --noEmit`, then esbuild to `main.js`).
- CI: `.github/workflows/ci.yml` runs `npm ci`, `npm test` and `npm run build` on pull requests and pushes to `main` (job `test`, Node 24).
- Manual checks run in the Composure test vault: `npm run vault` copies `main.js` and `manifest.json` into `../Composure/composure-test-vault/.obsidian/plugins/composure-companion/` (or `$COMPOSURE_VAULT/...`); enable in eval with `app.plugins.enablePluginAndSave('composure-companion')`. Scratch notes for plugin tests go in the vault's `Scratch/plugin/` (ignored by git there).
- On macOS Obsidian uses native menus by default (`nativeMenus` null), which are not in the DOM and not in screenshots taken through the app; to drive or capture plugin menus set `app.vault.setConfig('nativeMenus', false)` and put it back with `setConfig('nativeMenus', null)` afterwards. Click a header action with `el.click()`, then `.menu .menu-item` by text (`.mod-checked` marks a tick).
- When detaching extra leaves in `eval`, keep a reference to the remaining leaf: `getLeaf(false)` can return a leaf just detached. `processFrontMatter` rewrites the file even with an unchanged object; compare files and modification times from the shell.
