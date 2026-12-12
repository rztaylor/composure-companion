// What the presentation menu shows and what the plugin says after a choice.
// Pure logic: the Obsidian side passes in the note's `cssclasses` value and the body classes.

import { describe, parseCssClasses, PRESETS, type Choice, type Plan, type Preset } from "./presets.ts";

export const PRESET_LABEL: Readonly<Record<Preset, string>> = {
  technical: "Technical",
  editorial: "Editorial",
  portfolio: "Portfolio",
};

/**
 * The vault-wide default presentation, from the classes the theme's optional Style Settings choice puts
 * on `body` (`composure-default-technical` and so on). Editorial when the theme is active and no class
 * says otherwise; null (unknown) when the Composure theme is not active.
 */
export function vaultDefaultFrom(bodyClasses: Iterable<string>, themeActive: boolean): Preset | null {
  if (!themeActive) return null;
  const classes = new Set(bodyClasses);
  return PRESETS.find((p) => p !== "editorial" && classes.has(`composure-default-${p}`)) ?? "editorial";
}

export const defaultTitle = (vaultDefault: Preset | null): string =>
  vaultDefault ? `Use default (${PRESET_LABEL[vaultDefault]})` : "Use default";

export interface MenuEntry {
  choice: Choice;
  title: string;
  /** The note's explicit choice (or Use default when it has none). */
  checked: boolean;
  disabled: boolean;
}

export interface MenuState {
  entries: MenuEntry[];
  /** Short, non-interactive lines shown above the choices (conflict, unsupported value). */
  notes: string[];
}

export function menuState(raw: unknown, vaultDefault: Preset | null): MenuState {
  const parsed = parseCssClasses(raw);
  const notes: string[] = [];
  let current: Choice | null = null;
  if (!parsed.ok) {
    notes.push("This note's cssclasses can't be changed here");
  } else {
    const d = describe(parsed.classes, vaultDefault ?? undefined);
    current = d.explicit ?? "default";
    if (d.conflict && d.explicit) notes.push(`Several Composure classes: ${PRESET_LABEL[d.explicit]} is in effect`);
    if (parsed.form === "scalar" && parsed.classes.length > 1) {
      notes.push("Obsidian ignores several classes in one text value; choosing writes a list");
    }
  }
  const choices: Choice[] = ["default", ...PRESETS];
  const entries = choices.map((choice) => ({
    choice,
    title: choice === "default" ? defaultTitle(vaultDefault) : PRESET_LABEL[choice],
    checked: choice === current,
    disabled: false,
  }));
  return { entries, notes };
}

const choiceName = (choice: Choice, vaultDefault: Preset | null): string =>
  choice === "default" ? (vaultDefault ? `the default (${PRESET_LABEL[vaultDefault]})` : "the default") : PRESET_LABEL[choice];

/** The short notice after a choice: what is in place now, that nothing changed, or why nothing was written. */
export function outcomeMessage(plan: Plan, choice: Choice, vaultDefault: Preset | null): string {
  if (plan.kind === "refuse") return plan.reason;
  if (plan.kind === "noop") return `Already ${choiceName(choice, vaultDefault)}; nothing changed`;
  const name = choice === "default" ? (vaultDefault ? `default (${PRESET_LABEL[vaultDefault]})` : "default") : PRESET_LABEL[choice];
  return `Presentation: ${name}`;
}
