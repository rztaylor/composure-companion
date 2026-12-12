import { vaultDefaultFrom } from "../core/menu.ts";
import type { Preset } from "../core/presets.ts";

/**
 * The vault default presentation, if the Composure theme is active. The theme defines
 * `--composure-paper` on body; its optional Style Settings default puts `composure-default-*` on body.
 * Read only to label "Use default"; nothing depends on it.
 */
export function readVaultDefault(doc: Document = activeDocument): Preset | null {
  const body = doc.body;
  const themeActive = getComputedStyle(body).getPropertyValue("--composure-paper").trim() !== "";
  return vaultDefaultFrom(Array.from(body.classList), themeActive);
}
