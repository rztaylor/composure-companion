#!/usr/bin/env node
// Captures the material for the community listing's pictures (docs/media/listing/) and the user guide's
// pictures (docs/media/guide/) from the running Obsidian app, in the Composure test vault only, with the
// plugin as installed there. macOS (sips). What each picture shows is in docs/media/README.md.
// Usage: node scripts/capture-listing.mjs [name-part]     then: node scripts/render-listing.mjs
//
// It uses the theme repository's capture helpers (../Composure/scripts/run.mjs, or COMPOSURE_THEME_DIR).
// Notes are never written to: menus and dialogs are opened and photographed, and nothing in them is chosen
// or applied. The two notes it makes, for the Properties and class check pictures, are deleted again. For the
// first-use question the plugin's data.json is put aside and put back.
// Patchwork is off for the run (its buttons would sit beside the plugin's), and the status bar is hidden.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const theme = process.env.COMPOSURE_THEME_DIR ?? resolve(import.meta.dirname, "..", "..", "Composure");
const { obsidian, run, settled, showWindow } = await import(pathToFileURL(join(theme, "scripts", "run.mjs")).href);
const out = resolve(import.meta.dirname, "..", "docs", "media", "listing", "captures");
const guide = resolve(import.meta.dirname, "..", "docs", "media", "guide");
const tmp = mkdtempSync(join(tmpdir(), "companion-listing-"));
const only = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = (code, label) => obsidian(["eval", `code=${code.replace(/\s*\n\s*/g, " ")}`], { label }).replace(/^=> /, "");
const view = "app.workspace.getMostRecentLeaf().view";

const PROPS = "Demo/Lisbon in March.md";
const PROPS_TEXT = `---
status: Booked
start: 2027-03-12
end: 2027-03-19
travellers:
  - Ana
  - Jo
hotel: Casa do Largo
flight:
visa:
insurance:
rating:
tags:
  - travel
cssclasses:
  - composure-editorial
---
A week on the hills above the river, with no plan before ten in the morning.

## Getting around

Tram 28 climbs from the Baixa to Graça. Go early, or walk: every steep street ends at a view.

> [!tip] Buy the day card
> It covers the trams, the lifts and the ferry to Cacilhas.

## Where to eat

Grilled sardines in Alfama, custard tarts in Belém, and the market on the first evening.
`;

// The listing's captures are not kept in git. These ones are also in the user guide or the README, so a copy
// of each goes into docs/media/guide/, which is.
const GUIDE_ALSO = ["style-menu-light", "width-menu-dark", "block-quote-light", "tables-light", "tables-dark", "settings-light", "props-folded-light"];

// A note whose classes do nothing, for the class check's picture.
const CHECK = "Demo/Harbour walk.md";
const CHECK_TEXT = `---
cssclasses:
  - Composure-Editorial
  - composure-wider
  - composure-tables-striped
---
Down the steps from the old town to the quay, then east along the water as far as the lighthouse.

## The route

| Stretch | km | Minutes |
| --- | ---: | ---: |
| Old town to the quay | 1.2 | 20 |
| Quay to the fish market | 0.8 | 12 |
| Fish market to the lighthouse | 2.4 | 35 |
`;

// Pictures are taken at two pixels per point. The scale is set before \`open\` runs, because changing it
// closes an open menu. \`win\` is the expression for the Electron window to photograph.
function shoot(name, rect, open = "", win = "electronWindow", dir = out) {
  const png = join(tmp, `${name}.png`);
  const answer = ev(`(async () => {
    const wait = (ms) => new Promise(r => setTimeout(r, ms)); const limit = (p, ms) => Promise.race([p, wait(ms)]);
    const d = (${win}).webContents.debugger; const was = d.isAttached(); if (!was) d.attach('1.3');
    try {
      await limit(d.sendCommand('Emulation.setDeviceMetricsOverride', {width: 0, height: 0, deviceScaleFactor: 2, mobile: false}), 3000);
      await wait(500); ${open} await wait(500);
      for (let i = 0; i < 3; i++) { const r = await limit(d.sendCommand('Page.captureScreenshot', {format: 'png'}), 7000); if (r) { require('fs').writeFileSync(${JSON.stringify(png)}, Buffer.from(r.data, 'base64')); return 'ok'; } }
      return 'timed out';
    } catch (e) { return 'failed: ' + e.message; }
    finally { await limit(d.sendCommand('Emulation.clearDeviceMetricsOverride').catch(() => {}), 2000); if (!was) d.detach(); document.querySelectorAll('.menu').forEach(m => m.remove()); }
  })()`, name);
  if (answer !== "ok") throw new Error(`${name}: ${answer}`);
  const [x, y, w, h] = rect.map((n) => Math.round(n * 2));
  run("sips", ["-c", String(h), String(w), "--cropOffset", String(y), String(x), "-s", "format", "jpeg", "-s", "formatOptions", "84", png, "--out", join(dir, `${name}.jpg`)], { stdio: "ignore" });
  if (GUIDE_ALSO.includes(name)) copyFileSync(join(dir, `${name}.jpg`), join(guide, `${name}.jpg`));
  console.log(`Captured ${name}`);
}

// Waits for the mode: the first picture was once taken before it had changed.
const setMode = (dark) => {
  const answer = ev(`(async () => { app.changeTheme('${dark ? "obsidian" : "moonstone"}'); for (let i = 0; i < 60; i++) { if (document.body.classList.contains('theme-${dark ? "dark" : "light"}')) return 'ok'; await new Promise(r => setTimeout(r, 50)); } return 'still in the other mode'; })()`);
  if (answer !== "ok") throw new Error(answer);
};
async function note(name, file, { w, h, live = false, folded = true }) {
  ev(`electronWindow.setBounds({x: 14, y: 39, width: ${w}, height: ${h}}); 'ok'`);
  obsidian(["open", `path=${file}`]);
  settled({ label: name, file });
  ev(`(async () => { const v = ${view}; await v.setState({...v.getState(), mode: '${live ? "source" : "preview"}', source: false}, {history: false}); v.metadataEditor?.setCollapse?.(${folded}, false); return 'ok'; })()`);
  settled({ label: name });
  ev(`(() => { const v = ${view}; v.currentMode.applyScroll(0); document.activeElement?.blur(); return 'ok'; })()`);
  settled({ label: name });
}
const header = (label) => `[...${view}.containerEl.querySelectorAll('.view-actions .clickable-icon')].find(e => (e.getAttribute('aria-label') || '').startsWith('${label}')).click();`;


// The block menu of the first drawn block matching `selector`, opened from the plugin's own button. A real
// pointer move shows the hover bar, as a person would see it; the menu is opened and nothing is chosen.
const blockMenu = (selector) => `
  const host = [...${view}.containerEl.querySelectorAll('.cm-content ${selector}')].find(e => e.querySelector('.composure-companion-block-button'));
  if (!host) return 'no block button';
  const button = host.querySelector('.composure-companion-block-button'); const r = button.getBoundingClientRect();
  await limit(d.sendCommand('Input.dispatchMouseEvent', {type: 'mouseMoved', x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2)}), 2000);
  await wait(400); button.click();`;

// Name, the modes it is taken in, and how. W is the window width: narrow, so its text reads on a slide.
const W = 640, H = 720;
const ROAD = "Showcase/A slower road to Trinidad.md", RELEASE = "Showcase/Release checklist.md", TRAIL = "Showcase/Four days to Machu Picchu.md";
const shots = [
  ["style-menu", ["light", "dark"], async (name) => { await note(name, ROAD, { w: W, h: H }); shoot(name, [0, 0, W, H], header("Style")); }],
  ["width-menu", ["light", "dark"], async (name) => { await note(name, RELEASE, { w: W, h: H }); shoot(name, [0, 0, W, H], header("Width")); }],
  ["block-callout", ["light", "dark"], async (name) => { await note(name, ROAD, { w: W, h: 960, live: true }); shoot(name, [0, 0, W, 960], blockMenu(".cm-callout:has([data-callout=tip])")); }],
  ["block-quote", ["light", "dark"], async (name) => { await note(name, ROAD, { w: W, h: H, live: true }); shoot(name, [0, 0, W, H], blockMenu(".cm-callout:has([data-callout=quote])")); }],
  ["block-image", ["light", "dark"], async (name) => {
    await note(name, TRAIL, { w: W, h: H, live: true });
    const line = `v.data.split('\\n').findIndex(l => l === '## Dawn at the Sun Gate')`;
    for (let i = 0; i < 2; i++) { ev(`(() => { const v = ${view}; v.currentMode.applyScroll(${line}); return 'ok'; })()`); settled({ label: name }); }
    shoot(name, [0, 0, W, H], blockMenu(".image-embed"));
  }],
  ["tables", ["light", "dark"], async (name) => {
    await note(name, TRAIL, { w: 900, h: H });
    for (let i = 0; i < 2; i++) { ev(`(() => { const v = ${view}; v.currentMode.applyScroll(v.data.split('\\n').findIndex(l => l === '## The four days')); return 'ok'; })()`); settled({ label: name }); }
    // Switched on for the picture only: the panel previews, and Cancel puts the note back unwritten.
    shoot(name, [0, 0, 900, H], `app.commands.executeCommandById('composure-companion:choose-tables-embeds'); await wait(500);
      for (const t of ['Row numbers', 'Stripes']) [...document.querySelectorAll('.composure-companion-panel .setting-item')].find(e => e.querySelector('.setting-item-name')?.textContent === t)?.querySelector('.checkbox-container').click();`);
    ev(`(() => { [...document.querySelectorAll('.composure-companion-panel button')].find(b => b.textContent === 'Cancel').click(); return 'ok'; })()`);
  }],
  ["props-off", ["light", "dark"], async (name) => {
    await note(name, PROPS, { w: W, h: H });
    ev(`app.plugins.disablePlugin('composure-companion').then(() => 'off')`);
    try { await note(name, PROPS, { w: W, h: H, folded: false }); shoot(name, [0, 0, W, H]); }
    finally { ev(`app.plugins.enablePlugin('composure-companion').then(() => 'on')`); }
  }],
  ["props-on", ["light", "dark"], async (name) => { await note(name, PROPS, { w: W, h: H, folded: false }); shoot(name, [0, 0, W, H]); }],
  ["props-folded", ["light", "dark"], async (name) => { await note(name, PROPS, { w: W, h: H }); shoot(name, [0, 0, W, H]); }],
  ["settings", ["light", "dark"], async (name) => {
    // Settings has a window of its own in Obsidian 1.15. Colours is unfolded with Essentials.
    ev(`(async () => { app.setting.open(); await new Promise(r => setTimeout(r, 900)); app.setting.openTabById('composure-companion'); app.setting.win.electronWindow.setBounds({x: 40, y: 60, width: 900, height: 860}); return 'ok'; })()`);
    await sleep(700);
    try { shoot(name, [0, 0, 900, 860], "", "app.setting.win.electronWindow"); }
    finally { ev(`app.setting.close(); 'ok'`); }
  }],
  // The user guide's pictures (docs/media/guide/), one mode each.
  ["guide-check", ["light"], async (name) => {
    await note(name, CHECK, { w: 760, h: 640, folded: false });
    try { shoot(name, [0, 0, 760, 640], `app.commands.executeCommandById('composure-companion:check-classes'); await wait(600);`, "electronWindow", guide); }
    finally { ev(`(() => { [...document.querySelectorAll('.modal button')].find(b => b.textContent === 'Cancel')?.click(); return 'ok'; })()`); }
  }],
  ["guide-several", ["dark"], async (name) => {
    // The file list is shown for these two only. Notes are selected and the menu opened; in the second, a
    // style is chosen as far as the confirmation, which is then cancelled, so nothing is written.
    await note(name, RELEASE, { w: 900, h: 640 });
    const files = ["Showcase/A slower road to Trinidad.md", "Showcase/Four days to Machu Picchu.md", "Showcase/Havana in colour.md", "Showcase/Release checklist.md", "Showcase/Rome at first light.md"];
    const menu = `const fe = app.workspace.getLeavesOfType('file-explorer')[0].view; fe.tree.clearSelectedDoms?.();
      for (const p of ${JSON.stringify(files)}) fe.tree.selectItem(fe.fileItems[p]);
      const item = fe.fileItems[${JSON.stringify(files[0])}].selfEl; const r = item.getBoundingClientRect();
      item.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, button: 2, clientX: Math.round(r.right - 30), clientY: Math.round(r.top + 4)})); await wait(500);`;
    ev(`(async () => { app.workspace.leftSplit.expand(); await new Promise(r => setTimeout(r, 600)); const fe = app.workspace.getLeavesOfType('file-explorer')[0]; app.workspace.revealLeaf(fe); for (const [p, i] of Object.entries(fe.view.fileItems)) if (i.setCollapsed && p !== '/') await i.setCollapsed(p !== 'Showcase'); return 'ok'; })()`);
    try {
      shoot(`${name}-menu`, [0, 0, 900, 640], menu, "electronWindow", guide);
      shoot(`${name}-confirm`, [0, 0, 900, 640], `${menu} [...document.querySelectorAll('.menu .menu-item')].find(e => e.textContent.trim() === 'Technical').click(); await wait(600);`, "electronWindow", guide);
    } finally {
      ev(`(() => { [...document.querySelectorAll('.modal button')].find(b => b.textContent === 'Cancel' || b.textContent === 'Close')?.click(); app.workspace.getLeavesOfType('file-explorer')[0].view.tree.clearSelectedDoms?.(); app.workspace.leftSplit.collapse(); return 'ok'; })()`);
    }
  }],
  ["guide-insert", ["light"], async (name) => {
    await note(name, ROAD, { w: W, h: 860, live: true });
    shoot(name, [0, 0, W, 860], `const v = ${view}; const n = v.data.split('\\n').findIndex(l => l.startsWith('We came for two nights'));
      v.editor.setCursor({line: n, ch: 0}); v.editor.focus(); await wait(300);
      const el = v.containerEl.querySelector('.cm-content .cm-active'); const r = el.getBoundingClientRect();
      el.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, button: 2, clientX: Math.round(r.left + 40), clientY: Math.round(r.top + 10)})); await wait(500);`, "electronWindow", guide);
  }],
  ["guide-title-question", ["light"], async (name) => {
    // Asked when the plugin loads with no answer saved: the saved settings are put aside and put back.
    await note(name, ROAD, { w: 760, h: 640 });
    const data = join(theme, "composure-test-vault", ".obsidian", "plugins", "composure-companion", "data.json");
    const saved = existsSync(data) ? readFileSync(data, "utf8") : null;
    ev(`app.plugins.disablePlugin('composure-companion').then(() => 'off')`);
    try {
      rmSync(data, { force: true });
      ev(`app.plugins.enablePlugin('composure-companion').then(() => 'on')`);
      await sleep(1200);
      shoot(name, [0, 0, 760, 640], "", "electronWindow", guide);
    } finally {
      ev(`app.plugins.disablePlugin('composure-companion').then(() => 'off')`);
      if (saved === null) rmSync(data, { force: true }); else writeFileSync(data, saved);
      ev(`app.plugins.enablePlugin('composure-companion').then(() => 'on')`);
    }
  }],
  ["guide-rules", ["light"], async (name) => {
    // The Properties group, unfolded for the picture and folded again (the page remembers which are open).
    const group = `[...app.setting.activeTab.containerEl.querySelectorAll('.composure-companion-group-heading')].find(e => e.querySelector('.setting-item-name').textContent.trim() === 'Properties')`;
    ev(`(async () => { app.setting.open(); await new Promise(r => setTimeout(r, 900)); app.setting.openTabById('composure-companion'); app.setting.win.electronWindow.setBounds({x: 40, y: 60, width: 900, height: 860}); return 'ok'; })()`);
    await sleep(700);
    const was = ev(`${group}.getAttribute('aria-expanded')`);
    try {
      if (was !== "true") ev(`(() => { ${group}.click(); return 'ok'; })()`);
      ev(`(() => { ${group}.scrollIntoView({block: 'start'}); return 'ok'; })()`);
      await sleep(400);
      shoot(name, [225, 0, 675, 860], "", "app.setting.win.electronWindow", guide); // without the list of settings pages
    } finally {
      if (was !== "true") ev(`(() => { ${group}.click(); return 'ok'; })()`);
      ev(`app.setting.close(); 'ok'`);
    }
  }],
];

mkdirSync(out, { recursive: true });
mkdirSync(guide, { recursive: true });
if (existsSync(join(theme, "composure-test-vault", CHECK))) throw new Error(`${CHECK} already exists; not overwriting it`);
if (existsSync(join(theme, "composure-test-vault", PROPS))) throw new Error(`${PROPS} already exists; not overwriting it`);
const minimiseAgain = showWindow();
const before = JSON.parse(ev(`JSON.stringify({b: electronWindow.getBounds(), ls: app.workspace.leftSplit.collapsed, rs: app.workspace.rightSplit.collapsed, dark: document.body.classList.contains('theme-dark'), file: app.workspace.getActiveFile()?.path, nm: app.vault.getConfig('nativeMenus') ?? null, patchwork: !!app.plugins.plugins.patchwork})`));
try {
  ev(`app.workspace.leftSplit.collapse(); app.workspace.rightSplit.collapse(); app.vault.setConfig('nativeMenus', false); 'ok'`);
  if (before.patchwork) ev(`app.plugins.disablePlugin('patchwork').then(() => 'off')`);
  ev(`(() => { const st = document.createElement('style'); st.id = 'companion-listing-capture'; st.textContent = '.status-bar { display: none !important; }'; document.head.append(st); return 'ok'; })()`);
  writeFileSync(join(theme, "composure-test-vault", PROPS), PROPS_TEXT);
  writeFileSync(join(theme, "composure-test-vault", CHECK), CHECK_TEXT);
  await sleep(1500);
  for (const [key, modes, shot] of shots) {
    for (const mode of modes) {
      const name = `${key}-${mode}`;
      if (only && !name.includes(only)) continue;
      setMode(mode === "dark");
      await shot(name);
    }
  }
} finally {
  if (before.file) obsidian(["open", `path=${before.file}`]);
  rmSync(join(theme, "composure-test-vault", PROPS), { force: true });
  rmSync(join(theme, "composure-test-vault", CHECK), { force: true });
  setMode(before.dark);
  ev(`document.getElementById('companion-listing-capture')?.remove(); 'ok'`);
  if (before.patchwork) ev(`app.plugins.enablePlugin('patchwork').then(() => 'on')`);
  ev(`app.vault.setConfig('nativeMenus', ${before.nm}); electronWindow.setBounds(${JSON.stringify(before.b)}); app.workspace.leftSplit.${before.ls ? "collapse" : "expand"}(); app.workspace.rightSplit.${before.rs ? "collapse" : "expand"}(); 'ok'`);
  rmSync(tmp, { recursive: true, force: true });
  await sleep(1500);
  minimiseAgain();
  console.log("Restored Obsidian");
}
