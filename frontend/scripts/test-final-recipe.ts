import { giantPortraitSize } from "../src/features/chrono-layout";
import { typeRoles } from "../src/visual/lovable";

const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const root = path.join(path.dirname(process.argv[1]), "..");
const src = (file: string) => fs.readFileSync(path.join(root, file), "utf8");

for (const width of [288, 320, 350, 390, 430]) {
  for (const time of ["00:00", "+99:59", "99:59.99", "01:59:59", "99:59:59.99"]) {
    const size = giantPortraitSize(time, width, 180);
    const suffix = /\.\d{2}$/.exec(time)?.[0] ?? "";
    const base = suffix ? time.slice(0, -suffix.length) : time;
    const em = (text: string) => [...text].reduce((sum, ch) => sum + (ch === ":" || ch === "." ? .36 : .73), 0);
    assert(size >= 1 && size * (em(base) + .5 * em(suffix)) <= width - 8);
  }
}
const giant = src("src/components/giant-chrono.tsx");
assert.match(giant, /landscape \? previousSize : giantPortraitSize/);
assert.match(giant, /numberOfLines=\{1\} adjustsFontSizeToFit=\{!landscape\}/);
const home = src("app/index.tsx");
assert.match(home, /getItem\("roundr.welcome.v2"\)/);
assert.match(home, /showWelcome && !resumes.length/);
assert.match(home, /setItem\("roundr.welcome.v2", "seen"\)/);
const card = src("src/components/mode-card.tsx");
assert.match(card, /help: \{ width: 44, height: 44/);
assert.match(card, /helpMark: \{ width: 18, height: 18/);
assert.match(card, /<ModeIconTile color=\{pictogram\}/);
assert.match(src("src/features/lovable-free-config.tsx"), /<ModeIconTile color=\{color\}/);
assert.match(src("src/components/lovable/mode-icon-tile.tsx"), /width: 46, height: 46, borderRadius: 14/);
assert(typeRoles.pageTitle.fontSize > typeRoles.sectionTitle.fontSize);
assert(typeRoles.sectionTitle.fontSize > typeRoles.body.fontSize);
assert(typeRoles.body.fontSize > typeRoles.secondary.fontSize);
for (const file of ["configuration", "history-ui", "match-ui"]) {
  assert.match(src(`src/components/lovable/${file}.tsx`), /typeRoles\.pageTitle/);
}
console.log("Final recipe: one-time welcome, portrait width, shared icon tile, help target and shared typography roles passed");
