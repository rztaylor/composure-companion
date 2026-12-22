# Architecture

- Architectural units: `src/core/` (pure logic) and `src/ui/` (Obsidian wiring), joined by `src/main.ts` (the plugin class). Boundary document for the whole plugin: `README.md` ("What it owns", "What it does not own", "Layout"); there are no per-folder boundary files at this size.
- Dependency direction: `src/main.ts` → `src/ui/` → `src/core/`. `src/core/` imports nothing from `obsidian` or `src/ui/` and is unit-tested in `test/`; `src/ui/` holds no decisions that can be tested without the app.
- The class check (CCP-19) is the only code that changes the legacy `cssclass` property, through `src/ui/write.ts` like every other property write.
- Two write paths, both only on an explicit choice: `src/ui/write.ts` (`FileManager.processFrontMatter`) for properties, and `src/ui/blocks.ts` for the block options in a note's text (one editor transaction, the block under the cursor; owner, 2026-12-16, CCP-16) and the blocks inserted at the cursor (CCP-20). Nothing else writes to notes.
- Theme settings (CCP-25): `src/core/themeSettings.ts` applies the theme's settings contract, a copy bundled from `src/core/settings-contract.json` and pinned to a theme commit in `settings-contract.pin.json` (checked by `test/contract-pin.test.ts`; never fetched at run time). `src/ui/themeBody.ts` is the only place that puts theme classes and `--composure-user-*` variables on `body`, in every window, only while Composure is the active theme.
- Non-public Obsidian internals (the Properties editor's `setCollapse`) are used only in `src/ui/properties.ts`, behind a feature check. The same file wraps `MarkdownView.prototype.setViewData` (public) to fold after Obsidian loads a note (CCP-29); it is the plugin's only patched method, removed on unload.
- Imports use explicit `.ts` extensions so `node --test` can run the sources directly; esbuild bundles `src/main.ts` to `main.js` (CommonJS, `obsidian`, `electron`, `@codemirror/*`, `@lezer/*` external).
- `@codemirror/view` is imported only in `src/ui/blocks.ts` (`EditorView.findFromDOM`, `posAtDOM`, public CodeMirror API); Obsidian supplies it at run time and the build leaves it external.
- No runtime dependencies: `package.json` has only devDependencies, and `main.js` bundles no third-party code.
- Not enforced by a tool: the core's freedom from Obsidian imports is checked in review (`grep -l obsidian src/core` must be empty).
