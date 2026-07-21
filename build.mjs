// build.mjs — the static generator. Loads content, runs the validators (build
// FAILS on any violation), renders every page, and writes site/dist/.
//
//   node build.mjs
//
// Zero external dependencies; offline; no network requests of any kind.

import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { mkdirSync, writeFileSync, rmSync, cpSync, existsSync } from "node:fs";

import { loadDir, parseContentFile, loadJson, resolveChinese } from "./lib/content.mjs";
import { validate, readDossier } from "./validate.mjs";
import { severityRank, shownWitnesses } from "./templates/components.mjs";

import { renderLanding } from "./templates/landing.mjs";
import { renderCasePage } from "./templates/case.mjs";
import { renderCasesIndex } from "./templates/casesIndex.mjs";
import { renderFairness } from "./templates/fairness.mjs";
import { renderAppendix } from "./templates/appendix.mjs";
import { renderMethod } from "./templates/method.mjs";
import { renderSources } from "./templates/sources.mjs";
import { renderFindings } from "./templates/findings.mjs";
import { page } from "./templates/base.mjs";

function render404() {
  return page({
    title: "Not found · Suzuki vs. Zen",
    description: "Page not found.",
    activeNav: null,
    bodyClass: "page-404",
    main: `    <section class="notfound">
      <h1>Not here.</h1>
      <p>That line has drifted off the page. Try <a href="/cases/">the cases</a> or the <a href="/">landing</a>.</p>
    </section>`,
  });
}

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, "dist");

function writePage(relDir, html) {
  const dir = join(DIST, relDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html, "utf8");
}

function main() {
  console.log("Suzuki vs. Zen — building…\n");

  // ---- Load content ------------------------------------------------------
  const cases = loadDir(join(ROOT, "content", "cases"));
  const fairness = loadDir(join(ROOT, "content", "fairness"));
  const appendix = loadDir(join(ROOT, "content", "appendix"));
  const method = parseContentFile(join(ROOT, "content", "pages", "method.md"));
  const sources = parseContentFile(join(ROOT, "content", "pages", "sources.md"));
  const findings = parseContentFile(join(ROOT, "content", "pages", "findings.md"));
  const allowlist = loadJson(join(ROOT, "content", "refutation-allowlist.json"));
  const chineseMap = loadJson(join(ROOT, "content", "generated", "chinese.json"));

  // Inject verbatim Chinese (extracted from the dossier) into every content item.
  [...cases, ...fairness, ...appendix].forEach((it) => resolveChinese(it, chineseMap));

  console.log(`Loaded ${cases.length} cases, ${fairness.length} fairness items, ${appendix.length} appendix items.`);

  // ---- Validate (gate the build) ----------------------------------------
  const errors = validate({ cases, fairness, appendix, method, sources, findings, allowlist, corpusText: readDossier(ROOT) });
  if (errors.length) {
    console.error(`\n✗ Validation FAILED — ${errors.length} violation(s):\n`);
    errors.forEach((e) => console.error("  " + e));
    process.exit(1);
  }
  console.log("✓ All nine validation gates passed.\n");

  // ---- Sort cases by severity, then rank ---------------------------------
  cases.sort((a, b) => {
    const d = severityRank(a.severity) - severityRank(b.severity);
    if (d !== 0) return d;
    return (a.rank || 99) - (b.rank || 99);
  });

  // ---- Aggregates --------------------------------------------------------
  const scoreTotals = {
    cases: cases.length,
    // Actual line-anchored witness ROWS shown on the site (each opens in the
    // reader) — NOT a sum of the per-case corpus-occurrence counts.
    witnesses: cases.reduce((n, c) => n + shownWitnesses(c).length, 0),
    against: cases.reduce((n, c) => n + ((c.score && c.score.against) || 0), 0),
  };
  // Flagship = the resolved C1 cage/room case. The landing card grid shows the
  // five launch flagships only (tier 1, the default); second-wave case pages
  // (tier: 2) appear on /cases/ and in the totals.
  const flagship = cases.find((c) => c.slug === "cage-or-room-six-windows") || cases[0];
  const flagshipCases = cases.filter((c) => (c.tier || 1) === 1);

  // ---- Reset dist --------------------------------------------------------
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });

  // ---- Landing -----------------------------------------------------------
  writeFileSync(join(DIST, "index.html"),
    renderLanding({ flagship, flagships: flagshipCases, scoreTotals }), "utf8");

  // ---- Case pages (with prev/next + related) -----------------------------
  cases.forEach((c, i) => {
    const prev = cases[i - 1];
    const next = cases[i + 1];
    const related = cases
      .filter((o) => o.slug !== c.slug)
      .map((o) => {
        let why = "";
        if (o.suzuki.work === c.suzuki.work) why = `same work`;
        else if (o.source_text === c.source_text) why = `same source text`;
        else if (o.severity === c.severity) why = `same class`;
        return why ? { ...o, __why: why } : null;
      })
      .filter(Boolean)
      .slice(0, 3);
    writePage(join("cases", c.slug), renderCasePage(c, { prev, next, related }));
  });

  // ---- Cases index -------------------------------------------------------
  writePage("cases", renderCasesIndex({
    cases, scoreTotals,
    // 5 launch cases + 11 second-wave + 10 appendix items = 26 from the dossier,
    // + 3 exhaustive-run cases (lilies / whistle / posited-I) = 29. Keep this in
    // sync with the breakdown in templates/casesIndex.mjs (index-note).
    documentedCount: 29,
  }));

  // ---- Fairness ----------------------------------------------------------
  // The denominator, recomputed 2026-07-21 directly from the 13 coverage
  // ledgers (exhaustive/findings/coverage_R*.jsonl) after the R11/R12 re-sweep:
  // 11,423 CTUs enumerated; in scope with an identified Chinese-Zen source
  // 2,743 clean + 316 dup + 3 divergence = 3,062 (~90% faithful), plus 57
  // source-unidentifiable = ~3,100 in scope; 7,500 out-of-scope + 805
  // census-non-zen. Recall 98.4% per exhaustive/SAMPLING_AUDIT.md re-audit.
  // Keep these figures in sync with templates/landing.mjs and the method page.
  writePage("fairness", renderFairness({
    items: fairness,
    census: {
      enumerated: "11,423",
      recall: "98.4%",
      checkable: "3,100",
      clean: "2,743",
      faithfulPct: "90%",
      reDetections: 316,
      newDivergences: 3,
    },
  }));

  // ---- Appendix ----------------------------------------------------------
  writePage("appendix", renderAppendix({ entries: appendix }));

  // ---- Method + Sources + Findings ---------------------------------------
  writePage("method", renderMethod(method));
  writePage("sources", renderSources(sources));
  writePage("findings", renderFindings(findings));

  // ---- Copy static assets ------------------------------------------------
  cpSync(join(ROOT, "assets"), join(DIST, "assets"), { recursive: true });

  // ---- 404 (Cloudflare Pages convention) --------------------------------
  writeFileSync(join(DIST, "404.html"), render404(), "utf8");

  const pages = [
    "/",
    ...cases.map((c) => `/cases/${c.slug}/`),
    "/cases/", "/fairness/", "/appendix/", "/findings/", "/method/", "/sources/",
  ];
  console.log(`✓ Built ${pages.length} pages → ${DIST}\n`);
  pages.forEach((p) => console.log("   " + p));
}

main();
