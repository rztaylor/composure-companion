#!/usr/bin/env node
// Renders the community listing's pictures (docs/media/listing/NN-name.html) to 1200 x 800 JPEG with a
// local headless Chromium, and checks their size. Usage: node scripts/render-listing.mjs [name-part ...]
// The browser is CHROME, or the newest Playwright headless shell in ~/Library/Caches/ms-playwright.
// Offline. macOS (uses sips). Needs the theme repository beside this one, and captures/, which is not kept
// in git: run scripts/capture-listing.mjs first.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const dir = resolve(import.meta.dirname, "..", "docs", "media", "listing");
const run = (command, args) => execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60000, killSignal: "SIGKILL" });

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = join(homedir(), "Library", "Caches", "ms-playwright");
  const shells = existsSync(cache) ? readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse() : [];
  for (const shell of shells) for (const sub of readdirSync(join(cache, shell))) {
    const bin = join(cache, shell, sub, "chrome-headless-shell");
    if (existsSync(bin)) return bin;
  }
  throw new Error("No headless Chromium found: set CHROME to a Chrome or chrome-headless-shell binary.");
}

if (!existsSync(join(dir, "captures"))) throw new Error("No captures: run node scripts/capture-listing.mjs first.");
if (!existsSync(resolve(dir, "../../../../Composure/docs/media/deck/deck.css"))) throw new Error("The Composure repository must be checked out beside this one.");
const chrome = findChrome();
const parts = process.argv.slice(2);
const tmp = mkdtempSync(join(tmpdir(), "companion-listing-"));
try {
  for (const file of readdirSync(dir).filter((f) => /^\d\d-.*\.html$/.test(f) && (!parts.length || parts.some((p) => f.includes(p)))).sort()) {
    const png = join(tmp, `${file}.png`), jpg = join(dir, file.replace(/\.html$/, ".jpg"));
    run(chrome, ["--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=2",
      "--window-size=1200,800", "--virtual-time-budget=4000", `--screenshot=${png}`, pathToFileURL(join(dir, file)).href]);
    run("sips", ["-z", "800", "1200", "-s", "format", "jpeg", "-s", "formatOptions", "88", png, "--out", jpg]);
    const size = run("sips", ["-g", "pixelWidth", "-g", "pixelHeight", jpg]).match(/\d+$/gm).join(" x ");
    const bytes = statSync(jpg).size;
    if (size !== "1200 x 800" || bytes > 5e6) throw new Error(`${jpg}: ${size}, ${bytes} bytes; the directory takes 1200 x 800, up to 5 MB`);
    console.log(`Rendered ${file.replace(/\.html$/, ".jpg")}: ${size}, ${Math.round(bytes / 1000)} KB`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
