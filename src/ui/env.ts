import { vaultDefaultFrom, widthDefaultFrom } from "../core/menu.ts";
import type { Preset, Width } from "../core/presets.ts";

/**
 * The vault default note style: the Default note style theme setting when the Composure theme is active
 * (the theme defines `--composure-paper` on body; the default puts `composure-default-*` on body),
 * otherwise Editorial. Read only to tick the menus and name tooltips and notices; writes never depend on it.
 */
const themeActive = (body: HTMLElement) => getComputedStyle(body).getPropertyValue("--composure-paper").trim() !== "";

export function readVaultDefault(doc: Document = activeDocument): Preset {
  return vaultDefaultFrom(Array.from(doc.body.classList), themeActive(doc.body));
}

/** The vault default width (the Default width theme setting, `composure-default-width-*` on body), otherwise Standard. */
export function readWidthDefault(doc: Document = activeDocument): Width {
  return widthDefaultFrom(Array.from(doc.body.classList), themeActive(doc.body));
}
