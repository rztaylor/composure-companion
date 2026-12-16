// Choosing a note style or width for several selected notes at once: what will happen, and what did.
// Pure logic: each note is planned exactly as a single-note choice (planChangeIn).

import { planChangeIn, type Family } from "./presets.ts";

export interface BulkSummary {
  /** Notes a write would change. */
  change: number;
  /** Notes that already have the choice: not written. */
  already: number;
  /** Notes whose cssclasses can't be changed here: not written. */
  refused: number;
}

export function summarizeBulk<K extends string>(fam: Family<K>, raws: readonly unknown[], choice: K): BulkSummary {
  const s: BulkSummary = { change: 0, already: 0, refused: 0 };
  for (const raw of raws) {
    const kind = planChangeIn(fam, raw, choice).kind;
    if (kind === "write") s.change++;
    else if (kind === "noop") s.already++;
    else s.refused++;
  }
  return s;
}

const notes = (n: number) => `${n} ${n === 1 ? "note" : "notes"}`;

/** "Set 12 notes to Technical? 3 already are." plus what will be left alone. */
export function bulkConfirmText<K extends string>(fam: Family<K>, choice: K, s: BulkSummary, skipped: number): string {
  const label = fam.label[choice];
  const parts: string[] = [];
  if (s.change === 0) parts.push(`All ${notes(s.already)} are already ${label}.`);
  else {
    parts.push(`Set ${notes(s.change)} to ${label}?`);
    if (s.already) parts.push(`${s.already} already ${s.already === 1 ? "is" : "are"}.`);
  }
  if (s.refused) parts.push(`${s.refused} can't be changed here and will be left alone.`);
  if (skipped) parts.push(`${skipped} ${skipped === 1 ? "item that is not a note is" : "items that are not notes are"} skipped.`);
  return parts.join(" ");
}

export interface BulkOutcome {
  changed: number;
  already: number;
  refused: number;
  failed: number;
  skipped: number;
}

/** "Technical: 12 notes changed, 3 already set", naming only the outcomes that happened. */
export function bulkNoticeText<K extends string>(fam: Family<K>, choice: K, o: BulkOutcome): string {
  const parts = [`${notes(o.changed)} changed`];
  if (o.already) parts.push(`${o.already} already set`);
  if (o.refused) parts.push(`${o.refused} refused`);
  if (o.failed) parts.push(`${o.failed} failed`);
  if (o.skipped) parts.push(`${o.skipped} skipped (not notes)`);
  return `${fam.label[choice]}: ${parts.join(", ")}`;
}
