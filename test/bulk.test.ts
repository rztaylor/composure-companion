import test from "node:test";
import assert from "node:assert/strict";
import { bulkConfirmText, bulkNoticeText, summarizeBulk } from "../src/core/bulk.ts";
import { PRESENTATION, WIDTH } from "../src/core/presets.ts";

const T = "composure-technical";
const E = "composure-editorial";
const W = "composure-wide";

test("a mixed selection: to change, already set, refused", () => {
  const s = summarizeBulk(PRESENTATION, [undefined, [E], [T], [T, E], 7, "a, b", [W], T], "technical");
  assert.deepEqual(s, { change: 4, already: 2, refused: 2 });
});

test("width selections count width classes only", () => {
  assert.deepEqual(summarizeBulk(WIDTH, [[T], [W], [T, W]], "wide"), { change: 1, already: 2, refused: 0 });
});

test("the confirmation names what will change and what already is", () => {
  assert.equal(bulkConfirmText(PRESENTATION, "technical", { change: 12, already: 3, refused: 0 }, 0), "Set 12 notes to Technical? 3 already are.");
  assert.equal(bulkConfirmText(WIDTH, "full", { change: 1, already: 0, refused: 0 }, 0), "Set 1 note to Full width?");
  assert.equal(
    bulkConfirmText(PRESENTATION, "editorial", { change: 2, already: 1, refused: 1 }, 3),
    "Set 2 notes to Editorial? 1 already is. 1 can't be changed here and will be left alone. 3 items that are not notes are skipped.",
  );
  assert.equal(bulkConfirmText(PRESENTATION, "portfolio", { change: 0, already: 4, refused: 0 }, 0), "All 4 notes are already Portfolio.");
});

test("the closing notice counts every outcome", () => {
  assert.equal(bulkNoticeText(PRESENTATION, "technical", { changed: 12, already: 3, refused: 0, failed: 0, skipped: 0 }), "Technical: 12 notes changed, 3 already set");
  assert.equal(
    bulkNoticeText(WIDTH, "wide", { changed: 1, already: 0, refused: 2, failed: 1, skipped: 4 }),
    "Wider: 1 note changed, 2 refused, 1 failed, 4 skipped (not notes)",
  );
});
