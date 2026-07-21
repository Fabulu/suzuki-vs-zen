// case.mjs: the seven-part Case unit (PLAN §2.1), plus prev/next + related.
import { escapeHtml, renderInline, renderProse } from "../lib/util.mjs";
import { page } from "./base.mjs";
import { confrontationBlock, consensusTable, kwicList, scoreboard, microConfrontation, severitySlug } from "./components.mjs";

function verdictStrip(c) {
  const dictChip = c.dict_entry && c.dict_entry !== "none" && c.links && c.links.dict
    ? `<a class="chip chip-dict" href="${escapeHtml(c.links.dict)}" rel="noopener">Dictionary: ${escapeHtml(c.disputed_term.chinese)}</a>`
    : (c.dict_entry === "none" ? "" : `<span class="chip chip-dict">Dictionary: ${escapeHtml(c.disputed_term.chinese)}</span>`);
  return `<section class="verdict-strip">
    <p class="verdict-line">${renderInline(c.verdict)}</p>
    <div class="verdict-chips">
      <span class="chip">${escapeHtml(c.source_text)}</span>
      <span class="chip sev sev-${severitySlug(c.severity)}">${escapeHtml(c.severity)}</span>
      ${dictChip}
    </div>
  </section>`;
}

function evidenceHeader(c) {
  const s = c.score || {};
  const line = c.score_line
    ? renderInline(c.score_line)
    : `${s.for ?? 0} witnesses say ${escapeHtml(s.for_label || "the source reading")}. ${s.against ?? 0} say ${escapeHtml(s.against_label || "Suzuki's")}.`;
  return `<p class="evidence-score">${line}</p>`;
}

/**
 * Optional witness-graft blocks (exhaustive-run additions): each is a mini
 * confrontation of its own, a further Suzuki witness (possibly from another
 * work, possibly public-domain and fully quoted) set against a further
 * line-anchored source span. Rendered after the dictionary's evidence.
 */
function witnessBlocks(c) {
  const blocks = c.witness_blocks || [];
  return blocks.map((b) => {
    const wrapper = {
      suzuki: b.suzuki,
      source: b.source,
      disputed_term: { chinese: (b.source && b.source.key) || "" },
      gloss: [],
    };
    return `<section class="witness-block">
        <h2 class="section-h">${renderInline(b.heading)}</h2>
        ${b.note ? `<div class="witness-block-note">${renderProse(b.note)}</div>` : ""}
        ${confrontationBlock(wrapper)}
        ${b.after ? `<div class="witness-block-note">${renderProse(b.after)}</div>` : ""}
      </section>`;
  }).join("\n");
}

function fairnessFooter(c) {
  const l = c.links || {};
  const checks = [];
  if (l.cbeta) checks.push(`<a href="${escapeHtml(l.cbeta)}" rel="noopener">Open the source in ReadZen</a>`);
  if (l.dict && c.dict_entry !== "none") checks.push(`<a href="${escapeHtml(l.dict)}" rel="noopener">The ReadZen dictionary entry</a>`);
  if (l.reader) checks.push(`<a href="${escapeHtml(l.reader)}" rel="noopener">Read the passage in context</a>`);
  if (l.archive) {
    // Label the edition link with its actual host (archive.org vs gutenberg.org),
    // so the label never contradicts the destination.
    let host = "";
    try { host = new URL(l.archive).hostname.replace(/^www\./, ""); } catch { host = ""; }
    checks.push(`<a href="${escapeHtml(l.archive)}" rel="noopener">Suzuki's edition${host ? ` (${escapeHtml(host)})` : ""}</a>`);
  }
  const checkList = checks.length
    ? `<div class="check-yourself"><h3>Check it yourself</h3><ul>${checks.map((x) => `<li>${x}</li>`).join("")}</ul></div>`
    : "";
  const rev = (c.revision || []).map((r) => `<li><time>${escapeHtml(r.date)}</time>: ${escapeHtml(r.note)}</li>`).join("");
  return `<section class="fairness-footer">
    <div class="steelman">
      <h3>In fairness to Suzuki</h3>
      ${renderProse(c.steelman)}
    </div>
    ${checkList}
    <div class="corrections">
      <p>Think a call here is wrong? <a href="/method/#corrections">Tell us</a>. Corrections are published with the same prominence as the claim.</p>
      ${rev ? `<details class="revision"><summary>Revision history</summary><ul>${rev}</ul></details>` : ""}
    </div>
  </section>`;
}

export function renderCasePage(c, { prev, next, related } = {}) {
  const nav = `<nav class="case-nav" aria-label="Case navigation">
      ${prev ? `<a class="case-prev" href="/cases/${escapeHtml(prev.slug)}/"><span class="nav-dir">Previous</span><span class="nav-title">${renderInline(prev.disputed_term.chinese + " → “" + prev.disputed_term.suzuki + "”")}</span></a>` : "<span></span>"}
      ${next ? `<a class="case-next" href="/cases/${escapeHtml(next.slug)}/"><span class="nav-dir">Next</span><span class="nav-title">${renderInline(next.disputed_term.chinese + " → “" + next.disputed_term.suzuki + "”")}</span></a>` : "<span></span>"}
    </nav>`;

  const relatedHtml = related && related.length
    ? `<section class="related">
        <h2>Related cases</h2>
        <ul class="related-list">
          ${related.map((r) => `<li><a href="/cases/${escapeHtml(r.slug)}/">${escapeHtml(r.disputed_term.chinese)} → “${escapeHtml(r.disputed_term.suzuki)}” <span class="related-why">${escapeHtml(r.__why || "")}</span></a></li>`).join("")}
        </ul>
      </section>`
    : "";

  const main = `    <article class="case" data-severity="${escapeHtml(c.severity)}">
      ${verdictStrip(c)}

      <div class="case-body">
        <h2 class="section-h">The confrontation</h2>
        ${confrontationBlock(c)}

        <h2 class="section-h">The consensus</h2>
        ${consensusTable(c)}

        <h2 class="section-h">The dictionary's evidence</h2>
        ${evidenceHeader(c)}
        ${kwicList(c)}
        ${c.corpus_note ? `<p class="corpus-note">${renderInline(c.corpus_note)}</p>` : ""}

        ${witnessBlocks(c)}

        <h2 class="section-h">The literal reading</h2>
        <div class="literal-reading">${renderProse(c.literal_reading)}</div>

        <h2 class="section-h">The alteration</h2>
        <div class="alteration">${renderProse(c.alteration)}</div>

        ${fairnessFooter(c)}
      </div>

      ${relatedHtml}
      ${nav}
    </article>`;

  return page({
    title: `${c.disputed_term.chinese} → “${c.disputed_term.suzuki}” · Suzuki vs. Zen`,
    description: c.verdict.replace(/\{\{|\}\}/g, ""),
    activeNav: "Cases",
    bodyClass: "page-case",
    main,
  });
}
