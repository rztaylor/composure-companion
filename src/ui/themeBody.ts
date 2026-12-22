import type { App } from "obsidian";
import { bodyChanges, bodyState, EMPTY_STATE, type BodyState, type Mode, type ThemeValues } from "../core/themeSettings.ts";

const THEME = "Composure";

/**
 * Whether Composure is the active theme. `getConfig("cssTheme")` is not public API, so it is guarded; without it,
 * the theme is taken as active when it defines `--composure-paper` on body (as `env.ts` reads it).
 */
export function composureActive(app: App, doc: Document = app.workspace.containerEl.doc): boolean {
  const vault = app.vault as unknown as { getConfig?: (key: string) => unknown };
  if (typeof vault.getConfig === "function") return vault.getConfig("cssTheme") === THEME;
  return getComputedStyle(doc.body).getPropertyValue("--composure-paper").trim() !== "";
}

const modeOf = (body: HTMLElement): Mode => (body.classList.contains("theme-dark") ? "dark" : "light");

/**
 * Puts the theme settings on `body` in every window: the classes and `--composure-user-*` variables for the stored
 * values, only while Composure is the active theme. It changes only what it applied itself, and `clear()` takes all
 * of that away again.
 */
export class ThemeBody {
  private readonly applied = new Map<Document, BodyState>();
  private readonly docs = new Set<Document>();

  constructor(
    private readonly app: App,
    private readonly values: () => ThemeValues,
  ) {}

  addDocument(doc: Document): void {
    this.docs.add(doc);
    this.applyTo(doc);
  }

  removeDocument(doc: Document): void {
    this.docs.delete(doc);
    this.applied.delete(doc);
  }

  /** Bring every window's body in line with the stored values, the active theme and its mode. */
  apply(): void {
    for (const doc of this.docs) this.applyTo(doc);
  }

  /** Remove everything this plugin put on body. */
  clear(): void {
    for (const doc of this.docs) this.set(doc, EMPTY_STATE);
    this.applied.clear();
  }

  private applyTo(doc: Document): void {
    const next = composureActive(this.app, doc) ? bodyState(this.values(), modeOf(doc.body)) : EMPTY_STATE;
    this.set(doc, next);
  }

  private set(doc: Document, next: BodyState): void {
    const body = doc.body;
    const ch = bodyChanges(this.applied.get(doc) ?? EMPTY_STATE, next);
    if (ch.removeClasses.length) body.classList.remove(...ch.removeClasses);
    if (ch.addClasses.length) body.classList.add(...ch.addClasses);
    for (const v of ch.removeVariables) body.style.removeProperty(v);
    for (const [k, v] of Object.entries(ch.setVariables)) body.style.setProperty(k, v);
    this.applied.set(doc, next);
  }
}
