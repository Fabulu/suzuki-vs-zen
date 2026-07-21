// sources.mjs: bibliography + credits (PLAN §3.5). Suzuki editions, consensus
// translators, CBETA license, the dictionary.
import { escapeHtml, renderInline, renderProse } from "../lib/util.mjs";
import { page } from "./base.mjs";

function bibList(items) {
  return `<ul class="bib">${items.map((b) => `<li class="bib-item">
      <span class="bib-title">${renderInline(b.title)}</span>${b.detail ? ` <span class="bib-detail">${renderInline(b.detail)}</span>` : ""}${b.status ? ` <span class="chip bib-status">${escapeHtml(b.status)}</span>` : ""}
    </li>`).join("")}</ul>`;
}

export function renderSources(content) {
  const main = `    <section class="sources-head">
      <h1>Sources</h1>
      <p class="sources-lede">${renderInline(content.lede)}</p>
    </section>

    <section class="sources-block">
      <h2>Suzuki's works, as cited</h2>
      <p class="block-note">Editions matter: pagination differs across printings, so every case pins the specific edition and page. In-copyright works are quoted only in minimal fair-use spans (see <a href="/method/#fair-use">Method</a>).</p>
      ${bibList(content.suzuki)}
    </section>

    <section class="sources-block">
      <h2>Comparison translators</h2>
      <p class="block-note">Every translator whose rendering appears in a consensus row, credited in full, not just a surname in a table. Consensus rows are spot-checked against the physical books before a case ships.</p>
      ${bibList(content.translators)}
    </section>

    <section class="sources-block">
      <h2>The primary corpus &amp; the dictionary</h2>
      ${renderProse(content.corpus)}
      ${bibList(content.corpus_items)}
    </section>

    <section class="sources-block" id="cbeta-license">
      <h2>CBETA license &amp; credit</h2>
      ${renderProse(content.cbeta_license)}
    </section>`;

  return page({
    title: "Sources · Suzuki vs. Zen",
    description: "Bibliography and credits: every Suzuki edition, every comparison translator, the CBETA corpus and its license, and the evidence-first Zen dictionary.",
    activeNav: "Sources",
    bodyClass: "page-sources",
    main,
  });
}
