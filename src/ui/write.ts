import { Notice, type App, type TFile } from "obsidian";
import { outcomeMessageIn } from "../core/menu.ts";
import { applyPlan, planChangeIn, type Family, type Plan } from "../core/presets.ts";
import { planToggles, type Toggle } from "../core/toggles.ts";

/** Thrown inside processFrontMatter's callback to leave the file untouched (a no-op or a refusal). */
class NoWrite extends Error {
  constructor(readonly plan: Plan) {
    super("composure-companion: nothing to write");
  }
}

export type WriteResult =
  | { kind: "done"; plan: Plan }
  | { kind: "gone" }
  | { kind: "yaml" }
  | { kind: "error"; message: string };

/**
 * Write `choice` into the `cssclasses` of exactly `file`, the note captured when the menu or command
 * was opened. The plan is computed from the frontmatter Obsidian reads at write time, so changes made
 * meanwhile (another pane, sync, an external editor) are respected.
 *
 * processFrontMatter rewrites the file even when its callback changes nothing (checked in 1.15.1), so a
 * no-op or a refusal throws from the callback: Obsidian then writes nothing.
 */
export async function writeChoice<K extends string>(app: App, fam: Family<K>, file: TFile, choice: K | "default"): Promise<WriteResult> {
  // A renamed or moved note keeps its TFile (its path is updated), so it still matches; a deleted
  // note, or another file created at its old path, does not.
  if (app.vault.getAbstractFileByPath(file.path) !== file) return { kind: "gone" };
  try {
    let written: Plan = { kind: "noop" };
    await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
      const plan = planChangeIn(fam, frontmatter.cssclasses, choice);
      if (plan.kind !== "write") throw new NoWrite(plan);
      applyPlan(frontmatter, plan);
      written = plan;
    });
    return { kind: "done", plan: written };
  } catch (err) {
    if (err instanceof NoWrite) return { kind: "done", plan: err.plan };
    if (err instanceof Error && err.name === "YAMLParseError") return { kind: "yaml" };
    return { kind: "error", message: err instanceof Error ? err.message : String(err) };
  }
}

const NOT_CHANGED = "The note was not changed.";

export function messageFor<K extends string>(fam: Family<K>, result: WriteResult, choice: K | "default", vaultDefault: K): string {
  switch (result.kind) {
    case "done":
      return outcomeMessageIn(fam, result.plan, choice, vaultDefault);
    case "gone":
      return `The note was deleted or is no longer in the vault. ${NOT_CHANGED}`;
    case "yaml":
      return `This note's properties (YAML) can't be read. Fix them in the source first. ${NOT_CHANGED}`;
    case "error":
      return `Couldn't change the ${fam.name.toLowerCase()}: ${result.message}. ${NOT_CHANGED}`;
  }
}

/** Write, then say briefly what happened. Failures stay on screen longer. */
export async function chooseAndNotify<K extends string>(
  app: App,
  fam: Family<K>,
  file: TFile,
  choice: K | "default",
  vaultDefault: K,
): Promise<WriteResult> {
  const result = await writeChoice(app, fam, file, choice);
  const ok = result.kind === "done" && result.plan.kind !== "refuse";
  new Notice(messageFor(fam, result, choice, vaultDefault), ok ? 2500 : 8000);
  return result;
}

/**
 * Write all the panel's toggles into the `cssclasses` of exactly `file` in one `processFrontMatter`, planned
 * from the frontmatter at write time. No net change writes nothing (the callback aborts).
 */
export async function writeToggles(app: App, file: TFile, wanted: Readonly<Record<Toggle, boolean>>): Promise<WriteResult> {
  if (app.vault.getAbstractFileByPath(file.path) !== file) return { kind: "gone" };
  try {
    let written: Plan = { kind: "noop" };
    await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
      const plan = planToggles(frontmatter.cssclasses, wanted);
      if (plan.kind !== "write") throw new NoWrite(plan);
      applyPlan(frontmatter, plan);
      written = plan;
    });
    return { kind: "done", plan: written };
  } catch (err) {
    if (err instanceof NoWrite) return { kind: "done", plan: err.plan };
    if (err instanceof Error && err.name === "YAMLParseError") return { kind: "yaml" };
    return { kind: "error", message: err instanceof Error ? err.message : String(err) };
  }
}

/** Write the toggles, then say briefly what happened. */
export async function togglesAndNotify(app: App, file: TFile, wanted: Readonly<Record<Toggle, boolean>>): Promise<WriteResult> {
  const result = await writeToggles(app, file, wanted);
  let message: string;
  switch (result.kind) {
    case "done":
      message =
        result.plan.kind === "refuse" ? result.plan.reason
        : result.plan.kind === "noop" ? "Tables and embeds: nothing changed"
        : "Tables and embeds: saved";
      break;
    case "gone":
      message = `The note was deleted or is no longer in the vault. ${NOT_CHANGED}`;
      break;
    case "yaml":
      message = `This note's properties (YAML) can't be read. Fix them in the source first. ${NOT_CHANGED}`;
      break;
    case "error":
      message = `Couldn't change tables and embeds: ${result.message}. ${NOT_CHANGED}`;
  }
  const ok = result.kind === "done" && result.plan.kind !== "refuse";
  new Notice(message, ok ? 2500 : 8000);
  return result;
}
