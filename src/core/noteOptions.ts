// What the Note options panel saves: the Properties layout and the on/off classes (toggles.ts), decided together for one
// write. Pure logic, like presets.ts: no Obsidian, DOM or file access.

import { planChangeIn, PROPERTIES, type Plan, type PropertiesLayout } from "./presets.ts";
import { settingById, shownValue, type ThemeValues } from "./themeSettings.ts";
import { planToggles, type Toggle, type Vault } from "./toggles.ts";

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

/** The panel's name for a layout; Vault setting says what the vault's setting is: "Vault setting (List)". */
export function layoutLabel(layout: PropertiesLayout, values: ThemeValues): string {
  const label = PROPERTIES.label[layout];
  if (layout !== "vault") return label;
  const setting = settingById("composure-properties-display");
  if (setting.kind !== "choice") return label;
  const shown = shownValue(values, setting);
  const option = setting.options.find((o) => o.value === shown);
  return option ? `${label} (${option.label})` : label;
}
