// casesIndex.mjs, the case index / scoreboard (BUILD_PLAN §3.2).
// All cases are shown as one plain grid, sorted by severity server-side.
import { page } from "./base.mjs";
import { caseCard } from "./components.mjs";

export function renderCasesIndex({ cases, scoreTotals, documentedCount }) {
  const cards = cases.map((c) => caseCard(c)).join("\n");

  const main = `    <section class="index-head">
      <h1>The cases</h1>
      <p class="index-intro">Each card is one disputed rendering. The grid doubles as a scoreboard: across the built set, <strong>${scoreTotals.witnesses} line-anchored source witnesses</strong> back the attested reading and <strong>${scoreTotals.against}</strong> back Suzuki's, with hundreds to thousands more occurrences per case in the corpus. ${documentedCount} cases are documented in the dossier; the built set below grows case by case.</p>
      <div class="scoreline"><span class="scoreline-num">${scoreTotals.witnesses}</span><span class="scoreline-dash">–</span><span class="scoreline-num">${scoreTotals.against}</span><span class="scoreline-label">witnesses, built set</span></div>
    </section>

    <section class="index-grid">
      <div class="card-grid" id="case-grid">
        ${cards}
      </div>
    </section>

    <section class="index-note">
      <p>Three second-wave cases from the exhaustive run are built above alongside the five launch flagships; a further eleven verified cases and ten low-severity items on the <a href="/appendix/">appendix page</a> are being added one at a time. The <a href="/method/">method page</a> explains how a case earns its place here.</p>
    </section>`;

  return page({
    title: "The cases · Suzuki vs. Zen",
    description: "Every disputed Suzuki rendering, sorted by severity, each with a line-anchored witness scoreboard.",
    activeNav: "Cases",
    bodyClass: "page-index",
    main,
  });
}
