import { Plugin } from "obsidian";

/**
 * Composure Presets: picks a note's Composure presentation by editing its `cssclasses`.
 * The choosing logic is in `core/presets.ts`; this class only wires it into Obsidian.
 * It writes nothing on load: every change starts from an explicit choice by the person.
 */
export default class ComposurePresetsPlugin extends Plugin {
  onload(): void {
    // Commands, menus and the view action are registered here (COM-12).
  }
}
