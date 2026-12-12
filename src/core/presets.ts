// Stub: the tests are written first (red). Implemented in the next commit.
export const PRESETS = [] as const;
export type Preset = "technical" | "editorial" | "portfolio";
export type Choice = Preset | "default";
export type Plan = { kind: "noop" } | { kind: "write"; next: string[] | undefined; removed: string[]; added: string | null } | { kind: "refuse"; reason: string };
export const PRESET_CLASS = {} as Record<Preset, string>;
export const OWNED_CLASSES = new Set<string>();
export const isOwned = (_c: string): boolean => { throw new Error("not implemented"); };
export const parseCssClasses = (_raw: unknown): { ok: true; classes: string[]; form: string } | { ok: false; reason: string } => { throw new Error("not implemented"); };
export const describe = (_c: string[], _d?: Preset): { explicit: Preset | null; effective: Preset; conflict: boolean; owned: string[] } => { throw new Error("not implemented"); };
export const planChange = (_raw: unknown, _c: Choice): Plan => { throw new Error("not implemented"); };
export const applyPlan = (_fm: Record<string, unknown>, _p: Plan): void => { throw new Error("not implemented"); };
