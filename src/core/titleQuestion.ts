// The question asked once, the first time the plugin loads with Composure active: how the person titles their notes
// (CCP-30). Pure logic: which answer means which value of the theme's Page title setting, and whether to ask.

import type { ThemeValues } from "./themeSettings.ts";

/** The theme's Page title setting, whose value the answer chooses. */
export const TITLE_SETTING = "composure-title";

export interface TitleAnswer {
  name: string;
  description: string;
  button: string;
  /** The Page title option this habit suits. */
  value: string;
}

export const TITLE_ANSWERS: readonly TitleAnswer[] = [
  {
    name: "From the file name",
    description: "The file name is shown large above the note, as its title.",
    button: "Use the file name",
    value: "composure-title-full",
  },
  {
    name: "From a heading I write",
    description: "The file name becomes a small label, and the heading at the top of the note is its title.",
    button: "Use my heading",
    value: "composure-title-quiet",
  },
];

/** Ask only once, and never someone who has already changed Page title on the settings page. */
export const shouldAskTitle = (asked: boolean, values: ThemeValues): boolean => !asked && values[TITLE_SETTING] === undefined;
