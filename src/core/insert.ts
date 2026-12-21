// Starting points for the theme's Markdown that is hardest to type from memory: a featured quote, a
// quotation with its source, a bare callout and an image with a caption. Pure logic, like blocks.ts: no
// Obsidian, DOM or file access. The UI applies the one edit planned here through the editor, as a single
// undo step (src/ui/blocks.ts).

import type { TextEdit } from "./blocks.ts";

export const INSERT_KINDS = ["feature", "credit", "bare", "figure"] as const;
export type InsertKind = (typeof INSERT_KINDS)[number];

export const INSERT_LABEL: Readonly<Record<InsertKind, string>> = {
  feature: "Featured quote",
  credit: "Credited quotation",
  bare: "Bare callout",
  figure: "Captioned image…",
};

export interface InsertPlan {
  edit: TextEdit;
  /** The cursor (`from` equals `to`) or the placeholder to select, by offsets in the text after the edit. */
  select: { from: number; to: number };
}

/** Stands for the name under a quotation until it is typed over. */
const PLACEHOLDER = "Source";

interface Range {
  from: number;
  to: number;
}

// ---- Places where Markdown cannot be inserted --------------------------------------------------------

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const QUOTED = /^ {0,3}>/;
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

/** The properties, fenced code, quotations (callouts too) and tables of a note, each as a range of text. */
function closedRegions(text: string): Range[] {
  const lines = text.split("\n");
  const starts: number[] = [];
  let at = 0;
  for (const line of lines) {
    starts.push(at);
    at += line.length + 1;
  }
  const regions: Range[] = [];
  const add = (first: number, last: number) => regions.push({ from: starts[first], to: starts[last] + lines[last].length });

  let i = 0;
  if (lines[0].trimEnd() === "---") {
    const close = lines.findIndex((line, n) => n > 0 && line.trimEnd() === "---");
    if (close > 0) {
      add(0, close);
      i = close + 1;
    }
  }
  while (i < lines.length) {
    const first = i;
    const fence = FENCE.exec(lines[i])?.[1];
    if (fence) {
      const closes = (line: string) => {
        const m = FENCE.exec(line);
        return m !== null && m[1][0] === fence[0] && m[1].length >= fence.length && line.trim() === m[1];
      };
      i++;
      while (i < lines.length && !closes(lines[i])) i++;
      add(first, Math.min(i, lines.length - 1));
      i++;
    } else if (QUOTED.test(lines[i])) {
      while (i < lines.length && QUOTED.test(lines[i])) i++;
      add(first, i - 1);
    } else if (lines[i].includes("|") && lines[i + 1]?.includes("|") && TABLE_RULE.test(lines[i + 1])) {
      while (i < lines.length && lines[i].trim() !== "" && !QUOTED.test(lines[i]) && !FENCE.test(lines[i])) i++;
      add(first, i - 1);
    } else i++;
  }
  return regions;
}

// ---- The place ---------------------------------------------------------------------------------------

const MARKER = /^\s*(?:#{1,6}|(?:[-*+]|\d+[.)])(?:[ \t]+\[.\])?)[ \t]+/;
const isBlank = (s: string) => s.trim() === "";
const lineStart = (text: string, offset: number) => text.lastIndexOf("\n", offset - 1) + 1;
const lineEnd = (text: string, offset: number) => {
  const end = text.indexOf("\n", offset);
  return end < 0 ? text.length : end;
};

/** The selection without spaces around it and with a list or heading marker before it; null when it is empty. */
function selected(text: string, from: number, to: number): Range | null {
  const raw = text.slice(from, to);
  if (isBlank(raw)) return null;
  const start = from + raw.length - raw.trimStart().length;
  const begin = lineStart(text, start);
  const before = text.slice(begin, start);
  const whole = isBlank(before) || MARKER.exec(before)?.[0] === before;
  return { from: whole ? begin : start, to: to - (raw.length - raw.trimEnd().length) };
}

/** What an insertion at the cursor replaces: a blank line, the spaces it splits a line at, or nothing. */
function placeAt(text: string, offset: number): Range {
  const start = lineStart(text, offset);
  const end = lineEnd(text, offset);
  const before = text.slice(start, offset);
  const after = text.slice(offset, end);
  if (isBlank(before)) return { from: start, to: isBlank(after) ? end : start };
  // Splitting a heading or a list item would leave half of it behind: go after the line.
  if (isBlank(after) || MARKER.test(text.slice(start, end))) return { from: end, to: end };
  return { from: start + before.trimEnd().length, to: end - after.trimStart().length };
}

/** `block` in place of `at`, with a blank line between it and any text above and below. */
function setApart(text: string, at: Range, block: string): { edit: TextEdit; start: number } {
  const above = text.slice(0, at.from);
  const below = text.slice(at.to);
  const lead = isBlank(above) || /\n[ \t]*\n$/.test(above) ? "" : above.endsWith("\n") ? "\n" : "\n\n";
  const tail = isBlank(below) || /^\n[ \t]*\n/.test(below) ? "" : below.startsWith("\n") ? "\n" : "\n\n";
  return { edit: { from: at.from, to: at.to, insert: lead + block + tail }, start: at.from + lead.length };
}

// ---- The Markdown ------------------------------------------------------------------------------------

const LIST_ITEM = /^\s*[-*+]\s+\S/;

/** Whether quoted text already ends in its source: a one-item list, or `<cite>`. */
function hasCredit(lines: string[]): boolean {
  const last = lines[lines.length - 1];
  if (/^\s*<cite>/i.test(last)) return true;
  return lines.length > 1 && LIST_ITEM.test(last) && !LIST_ITEM.test(lines[lines.length - 2]);
}

/** A selected plain quotation without its `>`, so it is changed rather than quoted twice. */
function unquoted(lines: string[]): string[] {
  const plain = lines.every((line) => QUOTED.test(line)) && !/^ {0,3}>\s*\[!/.test(lines[0]);
  return plain ? lines.map((line) => line.replace(/^ {0,3}> ?/, "")) : lines;
}

/** A quotation or callout around `body`; the offsets to select are within `block`. */
function quoteBlock(kind: Exclude<InsertKind, "figure">, body: string | null): { block: string; select: Range } {
  const header = kind === "feature" ? ["> [!quote|feature]"] : kind === "bare" ? ["> [!note|bare]"] : [];
  const lines = body === null ? [""] : unquoted(body.split("\n"));
  const quoted = body === null ? ["> "] : lines.map((line) => (isBlank(line) ? ">" : `> ${line}`));
  const main = [...header, ...quoted].join("\n");
  const cursor = { from: main.length, to: main.length };
  if (kind === "bare" || hasCredit(lines)) return { block: main, select: cursor };
  const block = `${main}\n> - ${PLACEHOLDER}`;
  // With the quotation already there, the source is what is left to type.
  return { block, select: body === null ? cursor : { from: block.length - PLACEHOLDER.length, to: block.length } };
}

/** A vault path for `src`: readable, with only the characters escaped that would break the link or the HTML. */
function srcOf(path: string): string {
  return path
    .replace(/[%#?]/g, encodeURIComponent)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function figureBlock(image: string): { block: string; select: Range } {
  const upToCaption = `<figure>\n  <img src="${srcOf(image)}" alt="">\n  <figcaption>`;
  return { block: `${upToCaption}</figcaption>\n</figure>`, select: { from: upToCaption.length, to: upToCaption.length } };
}

// ---- Public ------------------------------------------------------------------------------------------

/**
 * Whether something can be inserted at the cursor or around the selection. Not inside properties, fenced
 * code, a table, a quotation or a callout, where it would break what is there; a selection may hold a
 * whole one.
 */
export function canInsert(text: string, from: number, to: number): boolean {
  const range = selected(text, from, to);
  return closedRegions(text).every((r) =>
    range ? range.to <= r.from || range.from > r.to || (range.from <= r.from && range.to >= r.to) : from < r.from || from > r.to,
  );
}

/**
 * The one edit that inserts `kind` at the cursor, or around the selection, and what to select after it.
 * A captioned image needs `image`, its path in the vault, and goes after a selection instead of around it.
 * Null when nothing can be inserted there.
 */
export function planInsert(text: string, from: number, to: number, kind: InsertKind, image?: string): InsertPlan | null {
  if (!canInsert(text, from, to)) return null;
  const range = selected(text, from, to);
  let made: { block: string; select: Range };
  let at: Range;
  if (kind === "figure") {
    if (!image) return null;
    made = figureBlock(image);
    at = placeAt(text, range ? lineEnd(text, range.to) : from);
  } else {
    made = quoteBlock(kind, range ? text.slice(range.from, range.to) : null);
    at = range ? { from: range.from - trailingSpaces(text, range.from), to: range.to + leadingSpaces(text, range.to) } : placeAt(text, from);
  }
  const { edit, start } = setApart(text, at, made.block);
  return { edit, select: { from: start + made.select.from, to: start + made.select.to } };
}

const trailingSpaces = (text: string, offset: number) => /[ \t]*$/.exec(text.slice(0, offset))![0].length;
const leadingSpaces = (text: string, offset: number) => /^[ \t]*/.exec(text.slice(offset))![0].length;
