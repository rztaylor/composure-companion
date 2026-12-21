import { App, FuzzySuggestModal, Notice, type Editor, type Menu, type TFile } from "obsidian";
import { isImagePath } from "../core/blocks.ts";
import { canInsert, INSERT_KINDS, INSERT_LABEL, type InsertKind } from "../core/insert.ts";
import { insertAt } from "./blocks.ts";

/**
 * Offers the theme's blocks for inserting: the editor menu's group, the commands, and the image
 * picker a captioned image needs. The writing itself is `insertAt` in src/ui/blocks.ts.
 */

export function insertable(editor: Editor): boolean {
  const offset = (side: "from" | "to") => editor.posToOffset(editor.getCursor(side));
  return canInsert(editor.getValue(), offset("from"), offset("to"));
}

export function chooseInsert(app: App, editor: Editor, kind: InsertKind): void {
  if (kind !== "figure") {
    insertAt(editor, kind);
    return;
  }
  const images = app.vault.getFiles().filter((f) => isImagePath(f.path));
  if (images.length === 0) new Notice("There are no images in this vault yet.");
  else new ImagePicker(app, editor, images).open();
}

/** The Insert Composure block group (Obsidian has an Insert submenu of its own); left out where nothing can be inserted, such as in code or a table. */
export function addInsertItems(app: App, menu: Menu, editor: Editor, section: string): void {
  if (!insertable(editor)) return;
  menu.addItem((item) => item.setTitle("Insert Composure block").setIsLabel(true).setSection(section));
  for (const kind of INSERT_KINDS) {
    menu.addItem((item) => item.setTitle(INSERT_LABEL[kind]).setSection(section).onClick(() => chooseInsert(app, editor, kind)));
  }
}

/** The vault's images, the most recently changed first. */
class ImagePicker extends FuzzySuggestModal<TFile> {
  constructor(
    app: App,
    private readonly editor: Editor,
    private readonly images: TFile[],
  ) {
    super(app);
    this.images.sort((a, b) => b.stat.mtime - a.stat.mtime);
    this.setPlaceholder("Choose an image to caption");
  }

  getItems(): TFile[] {
    return this.images;
  }

  getItemText(file: TFile): string {
    return file.path;
  }

  onChooseItem(file: TFile): void {
    // Planned again here: sync may have changed the note while the picker was open.
    if (!insertAt(this.editor, "figure", file.path)) new Notice("The note changed, so the image was not inserted. Try again.");
  }
}
