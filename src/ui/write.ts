import { Notice, type App, type TFile } from "obsidian";
import { outcomeMessage } from "../core/menu.ts";
import { applyPlan, planChange, type Choice, type Plan, type Preset } from "../core/presets.ts";

/** Thrown inside processFrontMatter's callback to leave the file untouched (a no-op or a refusal). */
class NoWrite extends Error {
  constructor(readonly plan: Plan) {
    super("composure-presets: nothing to write");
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
export async function writeChoice(app: App, file: TFile, choice: Choice): Promise<WriteResult> {
  // A renamed or moved note keeps its TFile (its path is updated), so it still matches; a deleted
  // note, or another file created at its old path, does not.
  if (app.vault.getAbstractFileByPath(file.path) !== file) return { kind: "gone" };
  try {
    let written: Plan = { kind: "noop" };
    await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
      const plan = planChange(frontmatter.cssclasses, choice);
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

export function messageFor(result: WriteResult, choice: Choice, vaultDefault: Preset | null): string {
  switch (result.kind) {
    case "done":
      return outcomeMessage(result.plan, choice, vaultDefault);
    case "gone":
      return `The note was deleted or is no longer in the vault. ${NOT_CHANGED}`;
    case "yaml":
      return `This note's properties (YAML) can't be read. Fix them in the source first. ${NOT_CHANGED}`;
    case "error":
      return `Couldn't change the presentation: ${result.message}. ${NOT_CHANGED}`;
  }
}

/** Write, then say briefly what happened. Failures stay on screen longer. */
export async function chooseAndNotify(app: App, file: TFile, choice: Choice, vaultDefault: Preset | null): Promise<WriteResult> {
  const result = await writeChoice(app, file, choice);
  const ok = result.kind === "done" && result.plan.kind !== "refuse";
  new Notice(messageFor(result, choice, vaultDefault), ok ? 2500 : 8000);
  return result;
}
