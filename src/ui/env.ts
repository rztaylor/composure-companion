import { vaultDefaultFrom, widthDefaultFrom } from "../core/menu.ts";
import type { Preset, Width } from "../core/presets.ts";

/**
 * The vault default presentation, if the Composure theme is active. The theme defines
 * `--composure-paper` on body; its optional Style Settings default puts `composure-default-*` on body.
 * Read only to label "Use default"; nothing depends on it.
 */
const themeActive = (body: HTMLElement) => getComputedStyle(body).getPropertyValue("--composure-paper").trim() !== "";

export function readVaultDefault(doc: Document = activeDocument): Preset | null {
  return vaultDefaultFrom(Array.from(doc.body.classList), themeActive(doc.body));
}

/** The vault default width (the theme's Style Settings `composure-default-width-*`), if the theme is active. */
export function readWidthDefault(doc: Document = activeDocument): Width | null {
  return widthDefaultFrom(Array.from(doc.body.classList), themeActive(doc.body));
}
