// fairness.mjs: the Fairness page (BUILD_PLAN §3, promoted to top-level nav).
// Same confrontation layout as a Case, but the two sides AGREE and the accent
// is a calm ink, not cinnabar (agreement is unmarked).
import { escapeHtml, renderInline, renderProse, cbetaUrl, citePage } from "../lib/util.mjs";
import { page } from "./base.mjs";

function faithfulBlock(item) {
  const s = item.suzuki || {};
  const src = item.source || {};
  const cite = [s.work, s.edition, s.year, citePage(s.page)].filter(Boolean).join(", ");
  return `<article class="faithful">
    <h2 class="faithful-title">${renderInline(item.title)}</h2>
    ${item.note ? `<p class="faithful-note">${renderInline(item.note)}</p>` : ""}
    <section class="confront confront-ink" aria-label="Agreement">
      <div class="confront-side">
        <p class="confront-label">D.T. Suzuki</p>
        <blockquote class="suzuki-quote">${renderInline(s.quote)}</blockquote>
        <p class="confront-cite">${renderInline(cite)}</p>
      </div>
      <div class="confront-seam confront-seam-ink" aria-hidden="true"></div>
      <div class="confront-side">
        <p class="confront-label">The source</p>
        <blockquote class="source-quote" lang="zh-Hant">${escapeHtml(src.chinese)}</blockquote>
        <p class="confront-cite">${escapeHtml(src.locus || "")}${src.locus ? " · " : ""}<a class="anchor-chip" href="${cbetaUrl(src.cbeta_anchor)}" rel="noopener">${escapeHtml(src.cbeta_anchor)}</a></p>
      </div>
    </section>
    ${item.body ? `<div class="faithful-body">${renderProse(item.body)}</div>` : ""}
  </article>`;
}

export function renderFairness({ items, census }) {
  const blocks = items.map(faithfulBlock).join("\n");
  const main = `    <section class="fairness-head">
      <h1>What Suzuki got right</h1>
      <p class="fairness-lede">The exhaustive sweep enumerated ${census.enumerated} candidate translated passages across Suzuki's collected Chan-relevant works and gave every one a terminal verdict (detector recall independently audited at ${census.recall}). About ${census.checkable} of them have a checkable Chinese Zen source. Roughly ${census.faithfulPct} of that checkable set is faithful: ${census.clean} passages with no flaggable divergence, against ${census.reDetections} re-detections of the already-documented cases and ${census.newDivergences} newly formalized ones. That is the load-bearing fact of this whole project: the alterations matter <em>because</em> they are exceptions, not the rule. Here are renderings where Suzuki and the corpus simply agree: same layout as a case, seam and all, but the two sides match and there is nothing to mark in red.</p>
    </section>

    <section class="fairness-list">
      ${blocks}
    </section>

    <section class="fairness-close">
      <p>The same evidence engine was turned on itself. Across 3,655 dictionary entries audited for the import words we flag in Suzuki, “ego” appears 0 times, “Godhead” 0, “psyche” 0, “unconscious” once (inside the refutation of exactly the reading Case A1 disputes), and “soul” eleven times, every one rendering 魂, the genuine soul-word, never 心. The comparison is symmetric; the <a href="/method/">method page</a> states it plainly.</p>
    </section>`;

  return page({
    title: "What Suzuki got right · Suzuki vs. Zen",
    description: "The documented faithful renderings, where Suzuki and the primary sources agree. Fairness is load-bearing.",
    activeNav: "Fairness",
    bodyClass: "page-fairness",
    main,
  });
}
