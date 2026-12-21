import test from "node:test";
import assert from "node:assert/strict";
import { canInsert, planInsert, type InsertKind } from "../src/core/insert.ts";
import { blocksAt } from "../src/core/blocks.ts";

/** Text with `¦` at the cursor, or `«` and `»` around the selection. */
function parse(marked: string): { text: string; from: number; to: number } {
  const cursor = marked.indexOf("¦");
  if (cursor >= 0) return { text: marked.replace("¦", ""), from: cursor, to: cursor };
  const from = marked.indexOf("«");
  const to = marked.indexOf("»") - 1;
  assert.ok(from >= 0 && to >= from, "test text needs ¦ or «»");
  return { text: marked.replace("«", "").replace("»", ""), from, to };
}

/** The text after inserting, with the new cursor or selection marked the same way. */
function insert(marked: string, kind: InsertKind, image?: string): string | null {
  const { text, from, to } = parse(marked);
  const plan = planInsert(text, from, to, kind, image);
  if (!plan) return null;
  const { edit, select } = plan;
  const out = text.slice(0, edit.from) + edit.insert + text.slice(edit.to);
  return select.from === select.to
    ? `${out.slice(0, select.from)}¦${out.slice(select.from)}`
    : `${out.slice(0, select.from)}«${out.slice(select.from, select.to)}»${out.slice(select.to)}`;
}

// ---- An empty line ----------------------------------------------------------------------------------

test("on an empty line, each kind is the documented Markdown with the cursor where the text goes", () => {
  assert.equal(insert("¦", "feature"), "> [!quote|feature]\n> ¦\n> - Source");
  assert.equal(insert("¦", "credit"), "> ¦\n> - Source");
  assert.equal(insert("¦", "bare"), "> [!note|bare]\n> ¦");
  assert.equal(
    insert("¦", "figure", "images/oasis.jpg"),
    '<figure>\n  <img src="images/oasis.jpg" alt="">\n  <figcaption>¦</figcaption>\n</figure>',
  );
});

test("a blank line separates the insertion from text above and below, and none is added twice", () => {
  assert.equal(insert("Above\n¦\nBelow", "bare"), "Above\n\n> [!note|bare]\n> ¦\n\nBelow");
  assert.equal(insert("Above\n\n¦\n\nBelow", "bare"), "Above\n\n> [!note|bare]\n> ¦\n\nBelow");
  assert.equal(insert("Above\n\n  ¦ \n", "bare"), "Above\n\n> [!note|bare]\n> ¦\n");
});

// ---- A line with text -------------------------------------------------------------------------------

test("at the start, middle and end of a line it starts on a new line and keeps the text", () => {
  assert.equal(insert("¦One two", "bare"), "> [!note|bare]\n> ¦\n\nOne two");
  assert.equal(insert("One ¦two", "bare"), "One\n\n> [!note|bare]\n> ¦\n\ntwo");
  assert.equal(insert("One two¦", "bare"), "One two\n\n> [!note|bare]\n> ¦");
  assert.equal(insert("One two¦\n\nNext", "credit"), "One two\n\n> ¦\n> - Source\n\nNext");
});

test("inside a heading or a list item it goes after the line instead of splitting it", () => {
  assert.equal(insert("## My ¦title\nText", "bare"), "## My title\n\n> [!note|bare]\n> ¦\n\nText");
  assert.equal(insert("- [ ] buy ¦milk", "bare"), "- [ ] buy milk\n\n> [!note|bare]\n> ¦");
  assert.equal(insert("1. fi¦rst\n2. second", "bare"), "1. first\n\n> [!note|bare]\n> ¦\n\n2. second");
  assert.equal(insert("¦## Title", "bare"), "> [!note|bare]\n> ¦\n\n## Title");
});

// ---- A selection ------------------------------------------------------------------------------------

test("selected text is wrapped, line by line", () => {
  assert.equal(insert("«One\n\nTwo»", "bare"), "> [!note|bare]\n> One\n>\n> Two¦");
  assert.equal(insert("A «middle» part", "bare"), "A\n\n> [!note|bare]\n> middle¦\n\npart");
  assert.equal(insert("Above\n\n«Line\n»Below", "bare"), "Above\n\n> [!note|bare]\n> Line¦\n\nBelow");
});

test("a wrapped quotation gets a credit line, its placeholder selected", () => {
  assert.equal(insert("«The world is a book.»", "feature"), "> [!quote|feature]\n> The world is a book.\n> - «Source»");
  assert.equal(insert("«The world is a book.»", "credit"), "> The world is a book.\n> - «Source»");
});

test("a selection that already ends in its credit keeps it", () => {
  assert.equal(insert("«A book.\n- Augustine»", "credit"), "> A book.\n> - Augustine¦");
  assert.equal(insert("«A book.\n- Augustine»", "feature"), "> [!quote|feature]\n> A book.\n> - Augustine¦");
});

test("a selected list or heading keeps its marker, even when only the words are selected", () => {
  assert.equal(insert("- «one\n- two»", "bare"), "> [!note|bare]\n> - one\n> - two¦");
  assert.equal(insert("## «Title»", "bare"), "> [!note|bare]\n> ## Title¦");
});

test("a selection of only spaces or line breaks counts as no selection", () => {
  assert.equal(insert("One«\n\n»Two", "bare"), "One\n\n> [!note|bare]\n> ¦\n\nTwo");
});

test("a captioned image goes after selected text and never replaces it", () => {
  assert.equal(
    insert("Keep «this»", "figure", "a.jpg"),
    'Keep this\n\n<figure>\n  <img src="a.jpg" alt="">\n  <figcaption>¦</figcaption>\n</figure>',
  );
});

// ---- Image paths ------------------------------------------------------------------------------------

test("an image path stays readable; only what would break the link or the HTML is escaped", () => {
  const src = (path: string) => /src="([^"]*)"/.exec(insert("¦", "figure", path) ?? "")?.[1];
  assert.equal(src("Trips/my photo (1) é.jpg"), "Trips/my photo (1) é.jpg");
  assert.equal(src('a & "b" <c>.jpg'), "a &amp; &quot;b&quot; &lt;c&gt;.jpg");
  assert.equal(src("a%20b #1?.jpg"), "a%2520b %231%3F.jpg");
  assert.equal(insert("¦", "figure"), null);
});

// ---- Where nothing is offered -----------------------------------------------------------------------

const offered = (marked: string) => {
  const { text, from, to } = parse(marked);
  return canInsert(text, from, to);
};

test("nothing is offered in properties, code, tables, quotations and callouts", () => {
  assert.equal(offered("---\ntitle: ¦x\n---\n"), false);
  assert.equal(offered("---\ntitle: x\n---¦\n"), false);
  assert.equal(offered("```js\nlet ¦a;\n```"), false);
  assert.equal(offered("~~~\n```\n¦\n~~~"), false);
  assert.equal(offered("```\nnever ¦closed"), false);
  assert.equal(offered("| a | b |\n| - | - |\n| 1 ¦| 2 |"), false);
  assert.equal(offered("a | b¦\n--|--\n1 | 2"), false);
  assert.equal(offered("> quoted ¦text"), false);
  assert.equal(offered("> [!tip]\n> ¦"), false);
  assert.equal(insert("```\n¦\n```", "bare"), null);
});

test("it is offered after properties and code, and around text with pipes or dashes", () => {
  assert.equal(offered("---\ntitle: x\n---\n¦"), true);
  assert.equal(offered("```\na\n```\n¦"), true);
  assert.equal(offered("Text\n\n---\n¦more\n\n---\n"), true);
  assert.equal(offered("this | that¦"), true);
  assert.equal(offered("---\nno closing line ¦here"), true);
});

test("a selection may hold a whole code block or table, but not start or end inside one", () => {
  assert.equal(insert("«Run:\n\n```\nls\n```»", "bare"), "> [!note|bare]\n> Run:\n>\n> ```\n> ls\n> ```¦");
  assert.equal(offered("«Run:\n```\nls»\n```"), false);
  assert.equal(offered("«Text\n\n> quo»ted"), false);
  assert.equal(offered("«| a | b |\n| - | - |\n| 1 | 2 |»"), true);
  assert.equal(offered("| a | b |\n«| - | - |\n| 1 | 2 |»"), false);
});

// ---- With the block options -------------------------------------------------------------------------

test("what is inserted is recognised by the block options", () => {
  const states = (kind: InsertKind) => {
    const plan = planInsert("", 0, 0, kind);
    assert.ok(plan);
    return blocksAt(plan.edit.insert, plan.select.from)[0]?.options.map((o) => `${o.option}:${o.on}`);
  };
  assert.deepEqual(states("feature"), ["bare:false", "boxed:false", "feature:true"]);
  assert.deepEqual(states("bare"), ["bare:true", "boxed:false"]);
});

test("a selected plain quotation is changed, not quoted twice", () => {
  assert.equal(insert("«> The world is a book.»", "feature"), "> [!quote|feature]\n> The world is a book.\n> - «Source»");
  assert.equal(insert("«> A book.\n> - Augustine»", "feature"), "> [!quote|feature]\n> A book.\n> - Augustine¦");
  assert.equal(insert("«> [!tip]\n> x»", "bare"), "> [!note|bare]\n> > [!tip]\n> > x¦");
});
