// The theme's options typed into a note's text, for the block under the cursor: `bare` and `boxed`
// (a callout's layout; opposites, so turning one on removes the other) and `feature` (featured
// quote) in a callout header's option text, and `hero` as an image's
// alt text. Pure logic, like presets.ts: no Obsidian, DOM or file access. The UI applies the one edit
// returned here through the editor, as a single undo step (src/ui/blocks.ts).

export const BLOCK_OPTIONS = ["bare", "boxed", "feature", "hero"] as const;
export type BlockOption = (typeof BLOCK_OPTIONS)[number];

export const OPTION_LABEL: Readonly<Record<BlockOption, string>> = {
  bare: "Bare callout",
  boxed: "Boxed callout",
  feature: "Featured quote",
  hero: "Hero image",
};

export interface OptionState {
  option: BlockOption;
  on: boolean;
  /** False when the option cannot be changed here; `reason` says why. */
  enabled: boolean;
  reason?: string;
}

export interface Block {
  kind: "callout" | "image";
  options: OptionState[];
}

/** One replacement in the note's text, by character offsets. */
export interface TextEdit {
  from: number;
  to: number;
  insert: string;
}

export function applyEdit(text: string, edit: TextEdit): string {
  return text.slice(0, edit.from) + edit.insert + text.slice(edit.to);
}

/** Callout types Obsidian draws as a quote; only these offer Featured quote. */
const QUOTE_TYPES = new Set(["quote", "cite"]);
const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp", "svg"]);

// ---- Lines ------------------------------------------------------------------------------------------

interface Line {
  start: number;
  text: string; // without the line break or a trailing \r
}

function linesOf(text: string): Line[] {
  const lines: Line[] = [];
  let start = 0;
  for (const raw of text.split("\n")) {
    lines.push({ start, text: raw.endsWith("\r") ? raw.slice(0, -1) : raw });
    start += raw.length + 1;
  }
  return lines;
}

function lineIndexAt(lines: Line[], offset: number): number {
  for (let i = lines.length - 1; i >= 0; i--) if (lines[i].start <= offset) return i;
  return 0;
}

// ---- Callouts ---------------------------------------------------------------------------------------

const QUOTE_PREFIX = /^ {0,3}((?:>[ \t]?)+)/;
const CALLOUT_HEADER = /^\[!([^\]|\s]+)(\|[^\]]*)?\]/;

/** The number of `>` that open a line, 0 for a line that is not quoted. */
function quoteDepth(line: string): { depth: number; prefix: number } {
  const m = QUOTE_PREFIX.exec(line);
  if (!m) return { depth: 0, prefix: 0 };
  return { depth: (m[1].match(/>/g) ?? []).length, prefix: m[0].length };
}

interface Callout {
  type: string;
  /** Offset of `[` and of the character after `]` in the whole text. */
  from: number;
  to: number;
  /** The option text after the pipe; null when there is no pipe. */
  meta: string | null;
  /** True when the callout is inside another callout. */
  nested: boolean;
}

/** Whether the callout whose header is on line `index` (at quote depth `depth`) is inside another callout. */
function insideCallout(lines: Line[], index: number, depth: number): boolean {
  let minDepth = depth;
  for (let i = index - 1; i >= 0; i--) {
    const q = quoteDepth(lines[i].text);
    if (q.depth === 0) return false;
    minDepth = Math.min(minDepth, q.depth);
    if (q.depth < depth && q.depth <= minDepth && CALLOUT_HEADER.test(lines[i].text.slice(q.prefix))) return true;
  }
  return false;
}

/** The innermost callout whose quoted lines contain the cursor's line. */
function calloutAt(lines: Line[], index: number): Callout | null {
  let minDepth = quoteDepth(lines[index].text).depth;
  if (minDepth === 0) return null;
  for (let i = index; i >= 0; i--) {
    const { depth, prefix } = quoteDepth(lines[i].text);
    if (depth === 0) return null;
    minDepth = Math.min(minDepth, depth);
    const m = CALLOUT_HEADER.exec(lines[i].text.slice(prefix));
    if (m && depth <= minDepth) {
      const from = lines[i].start + prefix;
      const meta = m[2] === undefined ? null : m[2].slice(1);
      return { type: m[1], from, to: from + m[0].length, meta, nested: insideCallout(lines, i, depth) };
    }
  }
  return null;
}

const wordIn = (meta: string | null, word: string) =>
  meta !== null && meta.split(/\s+/).some((w) => w.toLowerCase() === word);

function calloutBlock(c: Callout): Block {
  const options: OptionState[] = [
    { option: "bare", on: wordIn(c.meta, "bare"), enabled: true },
    { option: "boxed", on: wordIn(c.meta, "boxed"), enabled: true },
  ];
  if (QUOTE_TYPES.has(c.type.toLowerCase())) {
    // A featured quote is a display piece, like a hero image: only on a callout that is not inside
    // another. One already featured can still be turned off.
    const on = wordIn(c.meta, "feature");
    options.push(c.nested && !on
      ? { option: "feature", on, enabled: false, reason: "Only on a callout that is not inside another" }
      : { option: "feature", on, enabled: true });
  }
  return { kind: "callout", options };
}

/** `meta` with `word` added at the end; null stands for no option text. */
function withWord(meta: string | null, word: string): string {
  if (meta === null || meta.trim() === "") return word;
  const body = meta.trimEnd();
  return `${body} ${word}${meta.slice(body.length)}`;
}

/** `meta` with every `word` removed, other words and spacing kept; null when nothing is left. */
function withoutWord(meta: string | null, word: string): string | null {
  const src = meta ?? "";
  let rest = src.replace(new RegExp(`(^|\\s+)${word}(?=\\s|$)`, "gi"), "");
  if (!/^\s/.test(src)) rest = rest.replace(/^\s+/, "");
  return rest.trim() === "" ? null : rest;
}

/** Bare and Boxed are opposite layouts (theme COM-113): turning one on removes the other. */
const OPPOSITE: Readonly<Record<string, string>> = { bare: "boxed", boxed: "bare" };

/** The header with `word` added to or removed from its option text; other words and spacing kept. */
function calloutEdit(c: Callout, word: string, on: boolean): TextEdit {
  let meta: string | null;
  if (on) {
    const opposite = OPPOSITE[word];
    meta = withWord(opposite ? withoutWord(c.meta, opposite) : c.meta, word);
  } else meta = withoutWord(c.meta, word);
  return { from: c.from, to: c.to, insert: `[!${c.type}${meta === null ? "" : `|${meta}`}]` };
}

// ---- Image embeds -----------------------------------------------------------------------------------

interface Image {
  /** Offsets, in the whole text, of the alt text slot (empty when there is none). */
  altFrom: number;
  altTo: number;
  /** Offsets of everything after the target (wikilink) or inside the brackets (Markdown): the alt
   * text and the size, which turning hero on replaces. */
  optsFrom: number;
  optsTo: number;
  /** What turning hero on puts there (`|hero` or `hero`). */
  heroInsert: string;
  alt: string;
  size: boolean;
  start: number;
  end: number;
}

const WIKI_EMBED = /!\[\[([^\]|#^]+)([#^][^\]|]*)?((?:\|[^\]]*)?)\]\]/g;
const MD_IMAGE = /!\[([^\]]*)\]\(([^)]*)\)/g;
const SIZE = /^\s*\d+(x\d+)?\s*$/;

export const isImagePath = (path: string) => {
  const clean = path.trim().replace(/^<|>$/g, "").replace(/\s+"[^"]*"$/, "").split(/[?#]/)[0];
  const dot = clean.lastIndexOf(".");
  return dot > 0 && IMAGE_EXTENSIONS.has(clean.slice(dot + 1).toLowerCase());
};

function imagesOn(line: Line): Image[] {
  const found: Image[] = [];
  for (const m of line.text.matchAll(WIKI_EMBED)) {
    if (!isImagePath(m[1]) || m[2]) continue;
    const start = line.start + m.index;
    const pipeAt = start + 3 + m[1].length; // after `![[` and the target
    const parts = m[3] ? m[3].slice(1).split("|") : [];
    const size = parts.length > 0 && SIZE.test(parts[parts.length - 1]);
    const alt = (size ? parts.slice(0, -1) : parts).join("|");
    const end = start + m[0].length;
    found.push({ altFrom: pipeAt, altTo: pipeAt + (alt ? alt.length + 1 : 0), optsFrom: pipeAt, optsTo: end - 2, heroInsert: "|hero", alt, size, start, end });
  }
  for (const m of line.text.matchAll(MD_IMAGE)) {
    if (!isImagePath(m[2])) continue;
    const start = line.start + m.index;
    const parts = m[1].split("|");
    const size = parts.length > 1 && SIZE.test(parts[parts.length - 1]);
    const alt = (size ? parts.slice(0, -1) : parts).join("|");
    found.push({ altFrom: start + 2, altTo: start + 2 + alt.length, optsFrom: start + 2, optsTo: start + 2 + m[1].length, heroInsert: "hero", alt, size, start, end: start + m[0].length });
  }
  return found;
}

// A hero fills the width, so choosing Hero replaces a size (owner, 2026-12-16). Alt text is the person's
// words, so an image with alt text other than `hero` is not offered Hero. Turning Hero off removes only
// the word `hero`.
function imageBlock(img: Image): Block {
  const on = img.alt === "hero";
  if (!on && img.alt !== "")
    return { kind: "image", options: [{ option: "hero", on: false, enabled: false, reason: "Remove the alt text first" }] };
  return { kind: "image", options: [{ option: "hero", on, enabled: true }] };
}

function imageEdit(img: Image, on: boolean): TextEdit {
  return on ? { from: img.optsFrom, to: img.optsTo, insert: img.heroInsert } : { from: img.altFrom, to: img.altTo, insert: "" };
}

// ---- Public -----------------------------------------------------------------------------------------

interface Located {
  block: Block;
  edit: (option: BlockOption, on: boolean) => TextEdit;
}

function locate(text: string, offset: number): Located[] {
  const lines = linesOf(text);
  const index = lineIndexAt(lines, offset);
  const out: Located[] = [];
  for (const img of imagesOn(lines[index])) {
    if (offset >= img.start && offset <= img.end) out.push({ block: imageBlock(img), edit: (_o, on) => imageEdit(img, on) });
  }
  const callout = calloutAt(lines, index);
  if (callout) out.push({ block: calloutBlock(callout), edit: (o, on) => calloutEdit(callout, o, on) });
  return out;
}

/** The blocks around the cursor that have options, innermost first (an image before its callout). */
export function blocksAt(text: string, offset: number): Block[] {
  return locate(text, offset).map((l) => l.block);
}

/**
 * The one edit that turns `option` on or off for the block under the cursor, or null when there is
 * nothing to do: no block offers the option, it is disabled there, or it already has that state.
 */
export function planOption(text: string, offset: number, option: BlockOption, on: boolean): TextEdit | null {
  for (const l of locate(text, offset)) {
    const state = l.block.options.find((o) => o.option === option);
    if (!state) continue;
    if (!state.enabled || state.on === on) return null;
    return l.edit(option, on);
  }
  return null;
}

// ---- Blocks as Obsidian draws them ------------------------------------------------------------------

/**
 * The callout types Obsidian defines, with their aliases (help.obsidian.md, Callouts, "Supported types").
 * Other plugins write their own devices as callouts of other types (`[!collage]`, columns, cards), so a
 * control placed on a drawn callout goes only on these (owner, 2026-12-22, CCP-46).
 */
const OBSIDIAN_CALLOUTS = new Set([
  "note", "abstract", "summary", "tldr", "info", "todo", "tip", "hint", "important", "success", "check", "done",
  "question", "help", "faq", "warning", "caution", "attention", "failure", "fail", "missing", "danger", "error",
  "bug", "example", "quote", "cite",
]);

/** Whether the callout header at `offset` (as `drawnBlocks` gives it) has one of Obsidian's own types. */
export function isObsidianCallout(text: string, offset: number): boolean {
  const m = CALLOUT_HEADER.exec(text.slice(offset, offset + 200));
  return m !== null && OBSIDIAN_CALLOUTS.has(m[1].toLowerCase());
}

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const TABLE_ROW = /^\s*\|/;

/**
 * The blocks Obsidian draws from lines `fromLine` to `toLine` (0-based, inclusive), in the order it
 * draws them, so drawn elements can be matched to the text one by one: every callout, outer before
 * inner, by the offset of its header; and every image embed outside callouts and tables. Fenced code is
 * skipped. Without `toLine`, the run of quoted lines that starts at `fromLine` (a callout's own lines).
 * Each offset can be passed to `blocksAt` and `planOption`.
 */
export function drawnBlocks(text: string, fromLine: number, toLine?: number): { callouts: number[]; images: number[] } {
  const lines = linesOf(text);
  let last = Math.min(toLine ?? lines.length - 1, lines.length - 1);
  if (toLine === undefined) {
    last = fromLine;
    while (last + 1 < lines.length && quoteDepth(lines[last + 1].text).depth > 0) last++;
  }
  const callouts: number[] = [];
  const images: number[] = [];
  let fence: string | null = null;
  let prevDepth = 0;
  for (let i = fromLine; i <= last; i++) {
    const line = lines[i];
    const { depth, prefix } = quoteDepth(line.text);
    const body = line.text.slice(prefix);
    const f = FENCE.exec(body);
    if (fence) {
      if (f && f[1][0] === fence[0] && f[1].length >= fence.length) fence = null;
      prevDepth = depth;
      continue;
    }
    if (f) {
      fence = f[1];
      prevDepth = depth;
      continue;
    }
    if (depth > prevDepth && CALLOUT_HEADER.test(body)) callouts.push(line.start + prefix);
    if (depth === 0 && !TABLE_ROW.test(line.text)) for (const img of imagesOn(line)) images.push(img.start);
    prevDepth = depth;
  }
  return { callouts, images };
}
