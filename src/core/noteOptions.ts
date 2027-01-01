// What the Note options panel saves: the Properties layout and the on/off classes (toggles.ts), decided together for one
// write. Pure logic, like presets.ts: no Obsidian, DOM or file access.

import { planChangeIn, PROPERTIES, type Plan, type PropertiesLayout } from "./presets.ts";
import { settingById, shownValue, type ThemeValues } from "./themeSettings.ts";
import { planToggles, type Toggle, type ToggleGroup, type Vault } from "./toggles.ts";

/** What the panel says of its reach, under its title; the place that follows is a link where it can be opened. */
export const PANEL_INTRO = "These options change this note only. To change all your notes, use ";
export const SETTINGS_PLACE = "Settings → Composure Companion";

/**
 * The switches as the panel lists them, similar ones together and a small gap between sets: what is drawn on a table,
 * its text, then its width and place. (`TOGGLES` is the order classes are written in.)
 */
export const PANEL_TOGGLES: Readonly<Record<ToggleGroup, readonly (readonly Toggle[])[]>> = {
  Tables: [
    ["striped", "grid", "numbers"],
    ["small", "nowrap", "tabular"],
    ["wide", "center"],
  ],
  Embeds: [["seamless"]],
};

export interface NoteOptions {
  toggles: Readonly<Record<Toggle, boolean>>;
  /** The Properties layout chosen in the panel, or null when it was left as it was: the note's layout classes are then not touched. */
  layout: PropertiesLayout | null;
}

/** Decide what giving a note these options does to its `cssclasses`, in one write: each part by its own rules, one after the other. */
export function planNoteOptions(raw: unknown, { toggles, layout }: NoteOptions, vault?: Vault): Plan {
  const first = planToggles(raw, toggles, vault);
  if (first.kind === "refuse" || layout === null) return first;
  const second = planChangeIn(PROPERTIES, first.kind === "write" ? first.next : raw, layout);
  if (first.kind === "noop") return second;
  if (second.kind !== "write") return first;
  return { ...second, removed: [...first.removed, ...second.removed] };
}

/** The classes that show a layout on a view, for the panel's preview: present or absent. */
export const layoutPreview = (layout: PropertiesLayout): [cls: string, on: boolean][] =>
  PROPERTIES.keys.flatMap((k): [string, boolean][] => {
    const cls = PROPERTIES.classOf[k];
    return cls ? [[cls, k === layout]] : [];
  });

/** What the layout's Default is now, from the vault's setting: "Default is List." */
export function layoutDefaultText(values: ThemeValues): string {
  const setting = settingById("composure-properties-display");
  if (setting.kind !== "choice") return "";
  const shown = shownValue(values, setting);
  const option = setting.options.find((o) => o.value === shown);
  return option ? `${PROPERTIES.label.vault} is ${option.label}.` : "";
}
