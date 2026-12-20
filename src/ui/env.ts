import { noteWidthDefault } from "../core/menu.ts";
import type { Width } from "../core/presets.ts";

/** Whether the Composure theme is active: it defines `--composure-paper` on body. */
const themeActive = (body: HTMLElement) => getComputedStyle(body).getPropertyValue("--composure-paper").trim() !== "";

/**
 * The width a note without a width class follows, from its `cssclasses`: the default width of its note style
 * (the theme's per-style width setting, `composure-width-<style>-*` on body), otherwise that style's own default.
 * Read only to tick the width menu and name tooltips and notices; writes never depend on it.
 */
export function readWidthDefault(raw: unknown, doc: Document = activeDocument): Width {
  return noteWidthDefault(Array.from(doc.body.classList), themeActive(doc.body), raw);
}
