import { MarkdownView, Menu, Plugin, TFile } from "obsidian";
import { PRESET_LABEL } from "./core/menu.ts";
import { PRESETS, type Choice } from "./core/presets.ts";
import { readVaultDefault } from "./ui/env.ts";
import { addPresentationItems } from "./ui/menu.ts";
import { ViewActions } from "./ui/viewActions.ts";
import { chooseAndNotify } from "./ui/write.ts";

const isMarkdown = (file: unknown): file is TFile => file instanceof TFile && file.extension === "md";

/**
 * Composure Presets: picks a note's Composure presentation by editing its `cssclasses`.
 * The rules are in `core/`; this class only wires them into Obsidian. It writes nothing on load or when a
 * note is opened: every write starts from an explicit choice, for the note captured when the menu opened.
 */
export default class ComposurePresetsPlugin extends Plugin {
  private viewActions?: ViewActions;

  onload(): void {
    this.addChoiceCommands();

    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!isMarkdown(file)) return;
        menu.addItem((item) => item.setTitle("Presentation").setIsLabel(true).setSection("composure-presets"));
        addPresentationItems(this.app, menu, file, readVaultDefault(), (f, c) => void this.choose(f, c), "composure-presets");
      }),
    );

    const actions = new ViewActions(this.app.workspace, (view, el) => {
      if (isMarkdown(view.file)) this.openMenuAt(view.file, el);
    });
    this.viewActions = actions;
    this.register(() => actions.detachAll());
    this.app.workspace.onLayoutReady(() => {
      actions.attachAll();
      this.registerEvent(this.app.workspace.on("layout-change", () => actions.attachAll()));
      this.registerEvent(this.app.workspace.on("active-leaf-change", () => actions.attachAll()));
    });
  }

  private addChoiceCommands(): void {
    const commands: Array<[string, string, Choice]> = [
      ["use-default", "Use default presentation", "default"],
      ...PRESETS.map((p): [string, string, Choice] => [`use-${p}`, `Use ${PRESET_LABEL[p]} presentation`, p]),
    ];
    for (const [id, name, choice] of commands) {
      this.addCommand({
        id,
        name,
        checkCallback: (checking) => {
          const file = this.activeMarkdownFile();
          if (!file) return false;
          if (!checking) void this.choose(file, choice);
          return true;
        },
      });
    }
    this.addCommand({
      id: "choose",
      name: "Choose presentation…",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        const file = view?.file;
        if (!view || !isMarkdown(file)) return false;
        if (!checking) this.openMenuAt(file, this.viewActions?.actionOf(view) ?? view.contentEl);
        return true;
      },
    });
  }

  private activeMarkdownFile(): TFile | null {
    const file = this.app.workspace.getActiveViewOfType(MarkdownView)?.file;
    return isMarkdown(file) ? file : null;
  }

  /** Open the choices for `file` under `anchor`. The file is captured here, not looked up again later. */
  private openMenuAt(file: TFile, anchor: HTMLElement): void {
    const menu = new Menu();
    addPresentationItems(this.app, menu, file, readVaultDefault(), (f, c) => void this.choose(f, c));
    const rect = anchor.getBoundingClientRect();
    if (anchor.hasClass("composure-presets-action")) {
      menu.showAtPosition({ x: rect.right, y: rect.bottom, left: true }, anchor.doc);
    } else {
      menu.showAtPosition({ x: rect.left + rect.width / 2, y: rect.top + 40 }, anchor.doc);
    }
  }

  private async choose(file: TFile, choice: Choice): Promise<void> {
    await chooseAndNotify(this.app, file, choice, readVaultDefault());
  }
}
