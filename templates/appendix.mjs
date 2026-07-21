// appendix.mjs: the Appendix. Lower-provenance items (single witness, partial
// extraction, house-style-of-the-era), one compact block each, stated at their
// true weight (BUILD_PLAN §3).
import { escapeHtml, renderInline, renderProse, cbetaUrl, citePage } from "../lib/util.mjs";
import { page } from "./base.mjs";

function driftEntry(e) {
  const s = e.suzuki || {};
  const cite = [s.work, s.edition, s.year, citePage(s.page)].filter(Boolean).join(", ");
  const termLine = e.term
    ? `<p class="drift-term"><span class="drift-cn" lang="zh-Hant">${escapeHtml(e.term)}</span>${e.suzuki_reading ? ` <span class="drift-arrow" aria-hidden="true">→</span> <span class="drift-reading">“${escapeHtml(e.suzuki_reading)}”</span>` : ""}</p>`
    : "";
  const attested = e.attested ? `<p class="drift-attested"><span class="drift-attested-label">Attested:</span> ${renderInline(e.attested)}</p>` : "";
  return `<article class="drift">
    <h2 class="drift-title">${renderInline(e.title)}</h2>
    <p class="drift-meta"><span class="chip sev-minor">${escapeHtml(e.severity || "Minor drift")}</span> <span class="chip">${escapeHtml(e.source_text || "")}</span></p>
    ${termLine}
    ${attested}
    <p class="drift-body">${renderInline(e.body)}</p>
    <p class="drift-cite">${renderInline(cite)}${e.anchor ? ` · <a class="anchor-chip" href="${cbetaUrl(e.anchor)}" rel="noopener">${escapeHtml(e.anchor)}</a>` : ""}</p>
  </article>`;
}

export function renderAppendix({ entries }) {
  const blocks = entries.map(driftEntry).join("\n");
  const main = `    <section class="appendix-head">
      <h1>Appendix</h1>
      <p class="appendix-lede">These are documented divergences held out of the main case list because their provenance is thinner: a single witness where the flagship cases stack several, a partial extraction, or a rendering that may owe as much to the publishing conventions of its era as to Suzuki himself. They are real and checkable, not trivia. Each entry states the attested reading, links its source so you can weigh it yourself, and says why it stays minor.</p>
    </section>
    <section class="appendix-list">
      ${blocks || `<p class="stub-note">Entries are being transcribed from the dossier. This page is a labeled stub for the launch set; the ten Tier-3 items land one at a time.</p>`}
    </section>`;

  return page({
    title: "Appendix · Suzuki vs. Zen",
    description: "Lower-provenance divergences: real, documented, and checkable, kept apart from the flagship cases and stated at their true weight.",
    activeNav: "Appendix",
    bodyClass: "page-appendix",
    main,
  });
}
