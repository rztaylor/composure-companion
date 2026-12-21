import { noteWidthDefault } from "../core/menu.ts";
import type { Width } from "../core/presets.ts";

/**
 * The width a note without a width class follows, from its `cssclasses`: its note style's own width.
 * Read only to tick the width menu and name tooltips and notices; writes never depend on it.
 */
export function readWidthDefault(raw: unknown): Width {
  return noteWidthDefault(raw);
}
