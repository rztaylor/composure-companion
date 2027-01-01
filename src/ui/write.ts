import { Notice, type App, type TFile } from "obsidian";
import { applyRepair, planRepair, repairMessage, type RepairPlan } from "../core/check.ts";
import { outcomeMessageIn } from "../core/menu.ts";
import { planNoteOptions, type NoteOptions } from "../core/noteOptions.ts";
import { applyPlan, planChangeIn, type Family, type Plan } from "../core/presets.ts";
import type { Vault } from "../core/toggles.ts";

/** Thrown inside processFrontMatter's callback to leave the file untouched (a no-op or a refusal). */
class NoWrite<P> extends Error {
  constructor(readonly plan: P) {
    super("composure-companion: nothing to write");
  }
}

export type WriteResult<P = Plan> =
  | { kind: "done"; plan: P }
  | { kind: "gone" }
  | { kind: "yaml" }
  | { kind: "error"; message: string };

/**
 * Plan a change to the frontmatter of exactly `file`, the note captured when the menu, panel or command was
 * opened, and carry it out in one write. The plan is computed from the frontmatter Obsidian reads at write time,
 * so changes made meanwhile (another pane, sync, an external editor) are respected.
 *
 * processFrontMatter rewrites the file even when its callback changes nothing (checked in 1.15.1), so a
 * no-op or a refusal throws from the callback: Obsidian then writes nothing.
 */
async function writePlanned<P extends { kind: string }>(
  app: App,
  file: TFile,
  planFor: (frontmatter: Record<string, unknown>) => P,
  apply: (frontmatter: Record<string, unknown>, plan: P) => void,
): Promise<WriteResult<P>> {
  // A renamed or moved note keeps its TFile (its path is updated), so it still matches; a deleted
  // note, or another file created at its old path, does not.
  if (app.vault.getAbstractFileByPath(file.path) !== file) return { kind: "gone" };
  try {
    let written: P | undefined;
    await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
      const plan = planFor(frontmatter);
      if (plan.kind !== "write") throw new NoWrite(plan);
      apply(frontmatter, plan);
      written = plan;
    });
    if (!written) return { kind: "error", message: "Obsidian did not read the note's properties" };
    return { kind: "done", plan: written };
  } catch (err) {
    if (err instanceof NoWrite) return { kind: "done", plan: err.plan as P };
    if (err instanceof Error && err.name === "YAMLParseError") return { kind: "yaml" };
    return { kind: "error", message: err instanceof Error ? err.message : String(err) };
  }
}

/** Write `choice` into the note's `cssclasses`. */
export const writeChoice = <K extends string>(app: App, fam: Family<K>, file: TFile, choice: K | "default"): Promise<WriteResult> =>
  writePlanned(app, file, (fm) => planChangeIn(fam, fm.cssclasses, choice), applyPlan);

const NOT_CHANGED = "The note was not changed.";

export const YAML_MESSAGE = `This note's properties (YAML) can't be read. Fix them in the source first. ${NOT_CHANGED}`;

/** The notice for a write: `done` for one that reached a plan, or why it failed. `what` completes "Couldn't change …". */
function resultMessage<P>(result: WriteResult<P>, done: (plan: P) => string, what: string): string {
  switch (result.kind) {
    case "done":
      return done(result.plan);
    case "gone":
      return `The note was deleted or is no longer in the vault. ${NOT_CHANGED}`;
    case "yaml":
      return YAML_MESSAGE;
    case "error":
      return `Couldn't change ${what}: ${result.message}. ${NOT_CHANGED}`;
  }
}

/** Show the notice; failures and refusals stay on screen longer. */
function notify<P extends { kind: string }>(result: WriteResult<P>, message: string): void {
  const ok = result.kind === "done" && result.plan.kind !== "refuse";
  new Notice(message, ok ? 2500 : 8000);
}

/** Write, then say briefly what happened. */
export async function chooseAndNotify<K extends string>(
  app: App,
  fam: Family<K>,
  file: TFile,
  choice: K | "default",
  fallback: K,
): Promise<WriteResult> {
  const result = await writeChoice(app, fam, file, choice);
  notify(result, resultMessage(result, (plan) => outcomeMessageIn(fam, plan, choice, fallback), `the ${fam.name.toLowerCase()}`));
  return result;
}

const optionsMessage = (plan: Plan): string =>
  plan.kind === "refuse" ? plan.reason : plan.kind === "noop" ? "Note options: nothing changed" : "Note options: saved";

/** Write all the panel's choices into the note's `cssclasses` in one write, then say briefly what happened. */
export async function optionsAndNotify(app: App, file: TFile, wanted: NoteOptions, vault: Vault): Promise<WriteResult> {
  const result = await writePlanned(app, file, (fm) => planNoteOptions(fm.cssclasses, wanted, vault), applyPlan);
  notify(result, resultMessage(result, optionsMessage, "the note options"));
  return result;
}

/** Make the chosen fixes to the note's Composure classes in one write (CCP-19), then say briefly what happened. */
export async function repairAndNotify(app: App, file: TFile, ids: ReadonlySet<string>): Promise<WriteResult<RepairPlan>> {
  const result = await writePlanned(app, file, (fm) => planRepair(fm, ids), applyRepair);
  notify(result, resultMessage(result, repairMessage, "the note's Composure classes"));
  return result;
}
