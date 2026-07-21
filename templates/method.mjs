// method.mjs: the credibility load-bearing wall (BUILD_PLAN §3, PLAN §3.4).
// Scope is the Chan/Zen recorded-sayings canon only; includes the
// symmetric-audit note. (The Laṅkāvatāra material was removed by editorial
// decision; it is a Yogācāra sūtra, not part of the Zen canon, so it has no
// place on a Suzuki-vs-Zen site. Gate 7 in validate.mjs guards it from returning.)
import { escapeHtml, renderInline, renderProse } from "../lib/util.mjs";
import { page } from "./base.mjs";

function section(s) {
  const id = s.id ? ` id="${escapeHtml(s.id)}"` : "";
  return `<section class="method-section"${id}>
    <h2>${renderInline(s.heading)}</h2>
    ${renderProse(s.body)}
  </section>`;
}

export function renderMethod(content) {
  const before = (content.sections_before || []).map(section).join("\n");
  const after = (content.sections_after || []).map(section).join("\n");
  const auditNote = content.audit_note
    ? `<section class="method-section" id="symmetric-audit">
        <h2>${renderInline(content.audit_note.heading)}</h2>
        ${renderProse(content.audit_note.body)}
      </section>`
    : "";

  const main = `    <section class="method-head">
      <h1>Method</h1>
      <p class="method-lede">${renderInline(content.lede)}</p>
    </section>
    ${before}
    ${auditNote}
    ${after}`;

  return page({
    title: "Method · Suzuki vs. Zen",
    description: "How a case is made, what counts as evidence, what we do not claim, fair use, and corrections policy, scoped to the Chan/Zen recorded-sayings canon.",
    activeNav: "Method",
    bodyClass: "page-method",
    main,
  });
}
