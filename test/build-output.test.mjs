// build-output.test.mjs — end-to-end checks on the generated dist/.
//
// Runs the real generator once (extract-chinese + build.mjs) into dist/, then
// asserts on the emitted HTML: every expected page exists, the coverage
// denominator is consistent across pages, and every case's dictionary link uses
// the live #/dict/{term} permalink form (never the dead /dictionary/{id} form).
//
// These lock in the exhaustive-run page set and the cross-page number hygiene
// that the build-time gates in validate.mjs do NOT check.

import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");

const CASE_SLUGS = [
  "cage-or-room-six-windows",
  "egoism-or-the-posited-i",
  "lilies-of-the-field",
  "long-whistle-not-a-laugh",
  "mirror-stand-nowhere-shining",
  "no-mind-or-the-unconscious",
  "shit-stick-or-dirt-cleaner",
  "soul-or-mind-mirror-verse",
];

// The static top-level pages the exhaustive run must ship.
const TOP_PAGES = ["cases", "fairness", "findings", "method", "sources", "appendix"];

const distFile = (rel) => join(DIST, rel, "index.html");
const read = (rel) => readFileSync(distFile(rel), "utf8");

before(() => {
  // Build exactly as `npm run build` does: extract Chinese verbatim, then render.
  execFileSync(process.execPath, [join(ROOT, "tools", "extract-chinese.mjs")], { cwd: ROOT, stdio: "pipe" });
  execFileSync(process.execPath, [join(ROOT, "build.mjs")], { cwd: ROOT, stdio: "pipe" });
});

test("landing page is emitted", () => {
  assert.ok(existsSync(join(DIST, "index.html")), "dist/index.html missing");
});

test("all 8 case pages are emitted", () => {
  for (const slug of CASE_SLUGS) {
    assert.ok(existsSync(distFile(join("cases", slug))), `missing case page: /cases/${slug}/`);
  }
});

test("all top-level pages are emitted (cases, fairness, findings, method, sources, appendix)", () => {
  for (const p of TOP_PAGES) {
    assert.ok(existsSync(distFile(p)), `missing page: /${p}/`);
  }
});

test("fairness page includes the abrupt-doctrine-1927 control", () => {
  const html = read("fairness");
  assert.match(html, /abrupt-doctrine/, "fairness page missing the abrupt-doctrine-1927 item");
});

test("404 page is emitted (Cloudflare Pages convention)", () => {
  assert.ok(existsSync(join(DIST, "404.html")), "dist/404.html missing");
});

// ---- Denominator consistency (catches a future stale "291"/"3,100" drift) ----
//
// The coverage figures are authored in three independent places (landing.mjs,
// method.md, findings.md) and MUST agree. If a future edit changes one and not
// the others, the number will stop appearing on that page and this trips.
test("coverage denominator is consistent across landing, method, and findings", () => {
  const CANONICAL = [
    "11,423", // candidates enumerated
    "3,100",  // in-scope, checkable Chinese source
    "90%",    // faithful share of the checkable set
    "98.4%",  // audited detector recall
  ];
  const pages = { landing: readFileSync(join(DIST, "index.html"), "utf8"), method: read("method"), findings: read("findings") };
  for (const figure of CANONICAL) {
    for (const [name, html] of Object.entries(pages)) {
      assert.ok(html.includes(figure), `coverage figure "${figure}" not found on the ${name} page (denominator drift?)`);
    }
  }
});

test("fairness page carries the same enumerated + checkable denominator", () => {
  const html = read("fairness");
  for (const figure of ["11,423", "3,100", "98.4%"]) {
    assert.ok(html.includes(figure), `fairness page missing coverage figure "${figure}"`);
  }
});

// ---- Dictionary link format ------------------------------------------------
//
// Every case dict link must be the live SPA permalink #/dict/{term}; the old
// /dictionary/{id} route is dead and must never appear in a built case page.
test("no case page links the dead /dictionary/{id} route", () => {
  for (const slug of CASE_SLUGS) {
    const html = read(join("cases", slug));
    assert.ok(!html.includes("/dictionary/"), `case ${slug} still links the dead /dictionary/ route`);
  }
});

test("every case with a dict entry renders a #/dict/ permalink", () => {
  // soul-or-mind-mirror-verse carries dict_entry:"none" (no link expected);
  // every other case must render the #/dict/ chip.
  for (const slug of CASE_SLUGS) {
    if (slug === "soul-or-mind-mirror-verse") continue;
    const html = read(join("cases", slug));
    assert.ok(html.includes("#/dict/"), `case ${slug} missing a #/dict/ dictionary link`);
  }
});
