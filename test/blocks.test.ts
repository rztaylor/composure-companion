import test from "node:test";
import assert from "node:assert/strict";
import { blocksAt, drawnBlocks, isObsidianCallout, planOption, applyEdit, type BlockOption } from "../src/core/blocks.ts";

/** Text with a `|` marking the cursor; returns the text without it and the cursor offset. */
function at(marked: string): { text: string; offset: number } {
  const offset = marked.indexOf("¦");
  assert.ok(offset >= 0, "test text needs a ¦ cursor mark");
  return { text: marked.slice(0, offset) + marked.slice(offset + 1), offset };
}

function toggle(marked: string, option: BlockOption, on: boolean): string | null {
  const { text, offset } = at(marked);
  const edit = planOption(text, offset, option, on);
  return edit === null ? null : applyEdit(text, edit);
}

const states = (marked: string) => {
  const { text, offset } = at(marked);
  const [b] = blocksAt(text, offset);
  return b ? { kind: b.kind, options: b.options.map((o) => `${o.option}:${o.on ? "on" : "off"}${o.enabled ? "" : " (disabled)"}`) } : null;
};

// ---- Callouts ---------------------------------------------------------------------------------------

test("a callout offers Bare callout and Boxed callout; a quote callout also Featured quote", () => {
  assert.deepEqual(states("> [!tip]\n> Keep a ¦copy."), { kind: "callout", options: ["bare:off", "boxed:off"] });
  assert.deepEqual(states("> [!quote]\n> The world¦ is a book."), { kind: "callout", options: ["bare:off", "boxed:off", "feature:off"] });
  assert.deepEqual(states("> [!Cite|feature]\n> ¦x"), { kind: "callout", options: ["bare:off", "boxed:off", "feature:on"] });
  assert.deepEqual(states("> [!tip|wide BARE]-¦ Title"), { kind: "callout", options: ["bare:on", "boxed:off"] });
});

test("the cursor may be anywhere in the callout, header included", () => {
  assert.equal(states("¦> [!tip]\n> body")?.kind, "callout");
  assert.equal(states("> [!tip]\n> body¦")?.kind, "callout");
  assert.equal(states("> [!tip]\n>¦\n> more")?.kind, "callout");
});

test("outside a callout there is no block", () => {
  assert.equal(states("Plain ¦paragraph."), null);
  assert.equal(states("> A plain ¦quotation."), null);
  assert.equal(states("> [!tip]\n> body\n\nAfter¦ it."), null);
  assert.equal(states("| a | b |\n| - | - |\n| 1 ¦| 2 |"), null);
  assert.equal(states("> [!tip]\n> body\n¦"), null);
});

test("turning Bare callout on adds `bare` after the type, keeping fold, title and body", () => {
  assert.equal(toggle("> [!tip]\n> Keep ¦a copy.", "bare", true), "> [!tip|bare]\n> Keep a copy.");
  assert.equal(toggle("> [!tip]- Folded title\n> ¦x", "bare", true), "> [!tip|bare]- Folded title\n> x");
  assert.equal(toggle(">[!tip]+¦\n>x", "bare", true), ">[!tip|bare]+\n>x");
  assert.equal(toggle("> [!tip|wide]\n> ¦x", "bare", true), "> [!tip|wide bare]\n> x");
  assert.equal(toggle("> [!tip|]\n> ¦x", "bare", true), "> [!tip|bare]\n> x");
});

test("turning Bare callout off removes only that word, and the pipe when nothing is left", () => {
  assert.equal(toggle("> [!tip|bare]\n> ¦x", "bare", false), "> [!tip]\n> x");
  assert.equal(toggle("> [!tip|wide bare]- T\n> ¦x", "bare", false), "> [!tip|wide]- T\n> x");
  assert.equal(toggle("> [!tip|bare wide]\n> ¦x", "bare", false), "> [!tip|wide]\n> x");
  assert.equal(toggle("> [!tip|a Bare b]\n> ¦x", "bare", false), "> [!tip|a b]\n> x");
  assert.equal(toggle("> [!tip|barely]\n> ¦x", "bare", false), null);
});

test("Boxed callout adds or removes only the word boxed, keeping fold, title and other words", () => {
  assert.equal(toggle("> [!tip]\n> Keep ¦a copy.", "boxed", true), "> [!tip|boxed]\n> Keep a copy.");
  assert.equal(toggle("> [!tip]- Folded title\n> ¦x", "boxed", true), "> [!tip|boxed]- Folded title\n> x");
  assert.equal(toggle("> [!tip|wide]+ T\n> ¦x", "boxed", true), "> [!tip|wide boxed]+ T\n> x");
  assert.equal(toggle("> [!tip|wide boxed]- T\n> ¦x", "boxed", false), "> [!tip|wide]- T\n> x");
  assert.equal(toggle("> [!tip|Boxed]\n> ¦x", "boxed", false), "> [!tip]\n> x");
  assert.equal(toggle("> [!tip|boxedish]\n> ¦x", "boxed", false), null);
  assert.deepEqual(states("> [!tip|wide BOXED]-¦ T")?.options, ["bare:off", "boxed:on"]);
});

test("Boxed and Bare cannot both be on: choosing one removes the other, in one edit", () => {
  assert.equal(toggle("> [!tip|bare]\n> ¦x", "boxed", true), "> [!tip|boxed]\n> x");
  assert.equal(toggle("> [!tip|boxed]\n> ¦x", "bare", true), "> [!tip|bare]\n> x");
  assert.equal(toggle("> [!tip|wide bare]- T\n> ¦x", "boxed", true), "> [!tip|wide boxed]- T\n> x");
  assert.equal(toggle("> [!quote|feature boxed]\n> ¦x", "bare", true), "> [!quote|feature bare]\n> x");
  // Typed by hand with both, each shows as on; turning either off leaves the other.
  assert.deepEqual(states("> [!tip|boxed bare]\n> ¦x")?.options, ["bare:on", "boxed:on"]);
  assert.equal(toggle("> [!tip|boxed bare]\n> ¦x", "bare", false), "> [!tip|boxed]\n> x");
  assert.equal(toggle("> [!tip|boxed bare]\n> ¦x", "boxed", false), "> [!tip|bare]\n> x");
  // Turning one on when both are typed removes the other.
  assert.equal(toggle("> [!tip|boxed bare]\n> ¦x", "boxed", true), null);
});

test("a nested callout offers Boxed callout too", () => {
  assert.equal(toggle("> [!note]\n> outer\n> > [!tip]\n> > ¦inner", "boxed", true), "> [!note]\n> outer\n> > [!tip|boxed]\n> > inner");
});

test("round trips return exactly to the original", () => {
  for (const original of ["> [!tip]\n> x", "> [!tip]- T\n> x", "> [!tip|wide]+ T\n> x", "  > [!NOTE]\n  > x"]) {
    const cursor = original.length;
    const on = planOption(original, cursor, "bare", true);
    assert.ok(on, original);
    const withBare = applyEdit(original, on);
    const off = planOption(withBare, cursor + 5, "bare", false);
    assert.ok(off, withBare);
    assert.equal(applyEdit(withBare, off), original);
  }
});

test("choosing the current state, or an option the block does not offer, plans nothing", () => {
  assert.equal(toggle("> [!tip|bare]\n> ¦x", "bare", true), null);
  assert.equal(toggle("> [!tip]\n> ¦x", "bare", false), null);
  assert.equal(toggle("> [!tip]\n> ¦x", "feature", true), null);
  assert.equal(toggle("> [!tip]\n> ¦x", "hero", true), null);
  assert.equal(toggle("Plain ¦text", "bare", true), null);
});

test("Featured quote on and off on a quote callout", () => {
  assert.equal(toggle("> [!quote]\n> The world is a ¦book.", "feature", true), "> [!quote|feature]\n> The world is a book.");
  assert.equal(toggle("> [!quote|feature]-\n> ¦x", "feature", false), "> [!quote]-\n> x");
});

test("nested callouts: the innermost one around the cursor changes", () => {
  const doc = "> [!note]\n> outer\n> > [!tip]\n> > inner¦\n> back in outer";
  assert.equal(toggle(doc, "bare", true), "> [!note]\n> outer\n> > [!tip|bare]\n> > inner\n> back in outer");
  const outer = "> [!note]\n> outer\n> > [!tip]\n> > inner\n> back in¦ outer";
  assert.equal(toggle(outer, "bare", true), "> [!note|bare]\n> outer\n> > [!tip]\n> > inner\n> back in outer");
  assert.deepEqual(states(">> [!quote]\n>> ¦x"), { kind: "callout", options: ["bare:off", "boxed:off", "feature:off"] });
});

test("a quote callout inside another callout keeps Bare callout but greys Featured quote", () => {
  const nested = "> [!note]\n> outer\n> > [!quote]\n> > inner¦";
  assert.deepEqual(states(nested), { kind: "callout", options: ["bare:off", "boxed:off", "feature:off (disabled)"] });
  const { text, offset } = at(nested);
  assert.equal(blocksAt(text, offset)[0].options.find((o) => o.option === "feature")?.reason, "Only on a callout that is not inside another");
  assert.equal(toggle(nested, "feature", true), null);
  assert.equal(toggle(nested, "bare", true), "> [!note]\n> outer\n> > [!quote|bare]\n> > inner");
  // Already featured: it can still be turned off.
  const on = "> [!note]\n> > [!quote|feature]\n> > ¦x";
  assert.deepEqual(states(on), { kind: "callout", options: ["bare:off", "boxed:off", "feature:on"] });
  assert.equal(toggle(on, "feature", false), "> [!note]\n> > [!quote]\n> > x");
  // After the inner callout ends, a later quote callout at the top level is not nested.
  assert.deepEqual(states("> [!note]\n> > [!tip]\n\n> [!quote]\n> ¦x")?.options, ["bare:off", "boxed:off", "feature:off"]);
  // A quote callout in a plain blockquote is not inside a callout.
  assert.deepEqual(states("> plain\n> > [!quote]\n> > ¦x")?.options, ["bare:off", "boxed:off", "feature:off"]);
});

test("the edit touches only the callout header's brackets", () => {
  const { text, offset } = at("Before\n\n> [!tip] Title\n> body¦\n\nAfter");
  const edit = planOption(text, offset, "bare", true);
  assert.ok(edit);
  const header = text.indexOf("[!tip]");
  assert.ok(edit.from >= header && edit.to <= header + "[!tip]".length);
});

// ---- Image embeds: detection and plain images -------------------------------------------------------

test("an image embed under the cursor offers Hero", () => {
  assert.deepEqual(states("![[harbour.jpg¦]]"), { kind: "image", options: ["hero:off"] });
  assert.deepEqual(states("Text ![[harbour.jpg|hero]]¦"), { kind: "image", options: ["hero:on"] });
  assert.deepEqual(states("![](images/harbour.png¦)"), { kind: "image", options: ["hero:off"] });
  assert.deepEqual(states("¦![hero](images/harbour.png)"), { kind: "image", options: ["hero:on"] });
});

test("embeds that are not images, and text beside an image, are not blocks", () => {
  assert.equal(states("![[Some note¦]]"), null);
  assert.equal(states("![[clip.mp4¦]]"), null);
  assert.equal(states("![[harbour.jpg]] and ¦more"), null);
  assert.equal(states("[[harbour.jpg¦]]"), null);
});

test("Hero on and off for a plain image, both forms, exactly reversible", () => {
  assert.equal(toggle("![[harbour.jpg¦]]", "hero", true), "![[harbour.jpg|hero]]");
  assert.equal(toggle("![[harbour.jpg|hero¦]]", "hero", false), "![[harbour.jpg]]");
  assert.equal(toggle("![](images/a b.png¦)", "hero", true), "![hero](images/a b.png)");
  assert.equal(toggle("![hero](<images/a b.png>¦)", "hero", false), "![](<images/a b.png>)");
  assert.equal(toggle("![[harbour.jpg|hero]]¦", "hero", true), null);
  assert.equal(toggle("![[harbour.jpg]]¦", "hero", false), null);
});

test("an image embed inside a callout offers both, the image first", () => {
  const { text, offset } = at("> [!tip]\n> ![[harbour.jpg¦]]");
  assert.deepEqual(blocksAt(text, offset).map((b) => b.kind), ["image", "callout"]);
  assert.equal(toggle("> [!tip]\n> ![[harbour.jpg¦]]", "bare", true), "> [!tip|bare]\n> ![[harbour.jpg]]");
  assert.equal(toggle("> [!tip]\n> ![[harbour.jpg¦]]", "hero", true), "> [!tip]\n> ![[harbour.jpg|hero]]");
});

// ---- Image embeds with a size or alt text (owner, 2026-12-16: Hero replaces the size) ----

test("Hero replaces a size, and turning it off removes only the word", () => {
  assert.deepEqual(states("![[harbour.jpg|300¦]]"), { kind: "image", options: ["hero:off"] });
  assert.equal(toggle("![[harbour.jpg|300¦]]", "hero", true), "![[harbour.jpg|hero]]");
  assert.equal(toggle("![[harbour.jpg|300x200¦]]", "hero", true), "![[harbour.jpg|hero]]");
  assert.equal(toggle("![|300](images/h.jpg¦)", "hero", true), "![hero](images/h.jpg)");
  assert.equal(toggle("Text ![[harbour.jpg|300]]¦ more", "hero", true), "Text ![[harbour.jpg|hero]] more");
  // Hero with a size (typed by hand) is shown as on; turning it off keeps the size.
  assert.deepEqual(states("![[harbour.jpg|hero|300]]¦"), { kind: "image", options: ["hero:on"] });
  assert.equal(toggle("![[harbour.jpg|hero|300]]¦", "hero", false), "![[harbour.jpg|300]]");
  assert.equal(toggle("![hero|300](images/h.jpg¦)", "hero", false), "![|300](images/h.jpg)");
});

test("alt text keeps Hero greyed with the reason, and nothing is written", () => {
  assert.deepEqual(states("![[harbour.jpg|A harbour at dawn¦]]"), { kind: "image", options: ["hero:off (disabled)"] });
  assert.deepEqual(states("![A harbour](images/h.jpg¦)"), { kind: "image", options: ["hero:off (disabled)"] });
  assert.deepEqual(states("![A harbour|300](images/h.jpg¦)"), { kind: "image", options: ["hero:off (disabled)"] });
  const { text, offset } = at("![[harbour.jpg|A harbour|300¦]]");
  assert.equal(blocksAt(text, offset)[0].options[0].reason, "Remove the alt text first");
  assert.equal(toggle("![[harbour.jpg|A harbour¦]]", "hero", true), null);
  assert.equal(toggle("![A harbour|300](images/h.jpg¦)", "hero", true), null);
});

// ---- Blocks as Obsidian draws them, for buttons on drawn callouts and images (CCP-23) ----

test("drawn blocks list callouts outer first and images outside callouts, in text order", () => {
  const text = [
    "# Title", //                    0
    "![[a.jpg]]", //                 1
    "> [!note] Outer", //            2
    "> text ![[in-callout.jpg]]", // 3
    "> > [!tip|bare]", //            4
    "> > inner", //                  5
    "", //                           6
    "Text ![](b.png) more", //       7
    "```", //                        8
    "![[code.jpg]]", //              9
    "> [!warning] in code", //       10
    "```", //                        11
    "| ![[cell.jpg]] |", //          12
    "> plain quote", //              13
    "", //                           14
    "> [!quote]", //                 15
  ].join("\n");
  const d = drawnBlocks(text, 0, 15);
  assert.deepEqual(d.callouts.map((o) => blocksAt(text, o)[0].options.map((s) => s.option)), [["bare", "boxed"], ["bare", "boxed"], ["bare", "boxed", "feature"]]);
  assert.deepEqual(d.callouts.map((o) => text.slice(o, o + 6)), ["[!note", "[!tip|", "[!quot"]);
  assert.deepEqual(d.images.map((o) => text.slice(o, o + 6)), ["![[a.j", "![](b."]);
  assert.equal(blocksAt(text, d.images[1])[0].kind, "image");
});

test("drawn blocks of part of the text, and of a callout's own lines", () => {
  const text = "Intro\n\n> [!tip]\n> > [!note]\n> > x\n\n> [!quote]\n> y";
  assert.equal(drawnBlocks(text, 2).callouts.length, 2); // the run of quoted lines from line 2
  assert.equal(drawnBlocks(text, 6).callouts.length, 1);
  assert.deepEqual(drawnBlocks(text, 0, 1), { callouts: [], images: [] });
  // A quoted line that is not the first of its quote is not a callout.
  assert.equal(drawnBlocks("> text\n> [!tip]", 0).callouts.length, 0);
});

test("only Obsidian's own callout types count as its callouts", () => {
  const text = "> [!NOTE|bare] Title\n> a\n\n> [!collage-3g]\n> ![[a.jpg]]\n\n> [!cite]- Folded\n> b\n\n> [!my-own]\n> c\n\n> plain quote\n";
  const [note, collage, cite, own] = drawnBlocks(text, 0, 12).callouts;
  assert.equal(isObsidianCallout(text, note), true); // any letter case
  assert.equal(isObsidianCallout(text, collage), false); // another plugin's device
  assert.equal(isObsidianCallout(text, cite), true); // an alias
  assert.equal(isObsidianCallout(text, own), false); // a custom type
  assert.equal(isObsidianCallout(text, text.indexOf("plain")), false); // not a callout header
});
