import { EditorView } from "@codemirror/view";
import { App, Notice, SuggestModal, type Editor, type Menu } from "obsidian";
import { planInsert, type InsertKind } from "../core/insert.ts";
import { blocksAt, OPTION_LABEL, planOption, type BlockOption, type OptionState, type TextEdit } from "../core/blocks.ts";

/**
 * The second write path (owner, 2026-12-16): options typed into a note's text (`bare`, `boxed`, `feature`, `hero`)
 * for the block under the cursor, and new blocks inserted at it (`insertAt`, offered by src/ui/insert.ts).
 * Only on an explicit choice, only the one edit planned in src/core/blocks.ts or src/core/insert.ts, applied through the editor as one transaction, so it is one undo step. Nothing is
 * written when the block already has the chosen state.
 *
 * Two routes reach a block: the editor's own menu and the command, with the cursor in the block; and
 * Obsidian's menu for a link or an image drawn in Live Preview (the `file-menu` event with source
 * `link-context-menu`), where the right-clicked element is mapped back to the text with CodeMirror's public
 * `EditorView.findFromDOM` and `posAtDOM`, as Patchwork does.
 */

/** A note's text, a position in it, and a way to apply one edit as a single undoable change. */
export interface Target {
  text: string;
  offset: number;
  apply(edit: TextEdit): void;
}

function editorTarget(editor: Editor): Target {
  return {
    text: editor.getValue(),
    offset: editor.posToOffset(editor.getCursor()),
    apply: (edit) =>
      editor.transaction({ changes: [{ from: editor.offsetToPos(edit.from), to: editor.offsetToPos(edit.to), text: edit.insert }] }),
  };
}

export function viewTarget(view: EditorView, offset: number): Target {
  return {
    text: view.state.doc.toString(),
    offset,
    apply: (edit) => view.dispatch({ changes: { from: edit.from, to: edit.to, insert: edit.insert }, userEvent: "input" }),
  };
}

export function applyTo(target: Target, option: BlockOption, on: boolean): boolean {
  const edit = planOption(target.text, target.offset, option, on);
  if (!edit) return false;
  target.apply(edit);
  return true;
}

/** The options offered for the blocks under the cursor, innermost first. */
export function optionsAt(editor: Editor): OptionState[] {
  const t = editorTarget(editor);
  return blocksAt(t.text, t.offset).flatMap((b) => b.options);
}

/** Turns an option on or off at the cursor; returns false when nothing was written. */
export function applyOption(editor: Editor, option: BlockOption, on: boolean): boolean {
  return applyTo(editorTarget(editor), option, on);
}

/**
 * Inserts one of the theme's blocks at the cursor or around the selection, and leaves the cursor where the
 * text goes. Returns false, with nothing written, where it cannot go. `image` is for a captioned image.
 */
export function insertAt(editor: Editor, kind: InsertKind, image?: string): boolean {
  const offset = (side: "from" | "to") => editor.posToOffset(editor.getCursor(side));
  const plan = planInsert(editor.getValue(), offset("from"), offset("to"), kind, image);
  if (!plan) return false;
  const { edit, select } = plan;
  // Positions after the edit, which the editor cannot work out until it is made.
  const start = editor.offsetToPos(edit.from);
  const posIn = (at: number) => {
    const lines = edit.insert.slice(0, at - edit.from).split("\n");
    const last = lines[lines.length - 1].length;
    return { line: start.line + lines.length - 1, ch: lines.length === 1 ? start.ch + last : last };
  };
  editor.transaction({
    changes: [{ from: start, to: editor.offsetToPos(edit.to), text: edit.insert }],
    selection: { from: posIn(select.from), to: posIn(select.to) },
  });
  editor.focus();
  return true;
}

const titleOf = (o: OptionState) => (o.enabled || !o.reason ? OPTION_LABEL[o.option] : `${OPTION_LABEL[o.option]} (${o.reason.toLowerCase()})`);

/** Options already in a menu: Source mode fires both the editor menu and the link menu for one right-click. */
const shown = new WeakMap<Menu, Set<BlockOption>>();

export function addItems(menu: Menu, options: OptionState[], section: string, choose: (o: OptionState) => void): void {
  const seen = shown.get(menu) ?? new Set<BlockOption>();
  shown.set(menu, seen);
  for (const o of options) {
    if (seen.has(o.option)) continue;
    seen.add(o.option);
    menu.addItem((item) =>
      item.setTitle(titleOf(o)).setChecked(o.on).setDisabled(!o.enabled).setSection(section).onClick(() => choose(o)),
    );
  }
}

/** The block's options in the editor's right-click menu, each ticked when it is on. */
export function addBlockItems(menu: Menu, editor: Editor, section: string): void {
  addItems(menu, optionsAt(editor), section, (o) => applyOption(editor, o.option, !o.on));
}

/**
 * Hero for an image right-clicked in Live Preview, from Obsidian's link menu. `el` is the element the
 * right-click landed on; nothing is added unless it is inside an editor and an image embed is there.
 */
export function addImageItems(menu: Menu, el: Element, section: string): void {
  const editorEl = el.closest<HTMLElement>(".cm-editor");
  if (!editorEl) return;
  const view = EditorView.findFromDOM(editorEl);
  if (!view) return;
  let offset: number;
  try {
    offset = view.posAtDOM(el.closest(".internal-embed, .image-embed") ?? el);
  } catch {
    return;
  }
  const target = viewTarget(view, offset);
  const options = blocksAt(target.text, offset)
    .filter((b) => b.kind === "image")
    .flatMap((b) => b.options);
  addItems(menu, options, section, (o) => applyTo(viewTarget(view, offset), o.option, !o.on));
}

/** "Style this block…": the same options in a picker, for the keyboard and the command palette. */
export class BlockOptionsModal extends SuggestModal<OptionState> {
  constructor(
    app: App,
    private readonly editor: Editor,
    private readonly options: OptionState[],
  ) {
    super(app);
    this.setPlaceholder("Style this block");
  }

  getSuggestions(query: string): OptionState[] {
    const q = query.trim().toLowerCase();
    return this.options.filter((o) => OPTION_LABEL[o.option].toLowerCase().includes(q));
  }

  renderSuggestion(o: OptionState, el: HTMLElement): void {
    el.createDiv({ text: OPTION_LABEL[o.option] });
    const state = o.enabled ? (o.on ? "On: choose to turn off" : "Off: choose to turn on") : (o.reason ?? "Not available here");
    el.createEl("small", { text: state, cls: "composure-companion-block-state" });
  }

  onChooseSuggestion(o: OptionState): void {
    if (!o.enabled) {
      new Notice(`${OPTION_LABEL[o.option]}: ${(o.reason ?? "not available here").toLowerCase()}`);
      return;
    }
    applyOption(this.editor, o.option, !o.on);
  }
}
