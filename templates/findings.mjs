// findings.mjs: the synthesis page ("What we found", /findings/). The capstone
// essay that connects the measured denominator, the families of alteration,
// the choice-not-ignorance controls, and the fairness posture. Prose only: it
// synthesizes and links; the case pages carry the evidence apparatus. Reuses
// the method page's section styling (the classes are global in site.css).
import { escapeHtml, renderInline, renderProse } from "../lib/util.mjs";
import { page } from "./base.mjs";

function section(s) {
  const id = s.id ? ` id="${escapeHtml(s.id)}"` : "";
  return `<section class="method-section findings-section"${id}>
    <h2>${renderInline(s.heading)}</h2>
    ${renderProse(s.body)}
  </section>`;
}

export function renderFindings(content) {
  const sections = (content.sections || []).map(section).join("\n");

  const main = `    <section class="method-head findings-head">
      <h1>${renderInline(content.title || "What we found")}</h1>
      <p class="method-lede">${renderInline(content.lede)}</p>
    </section>
    ${sections}`;

  return page({
    title: "What we found · Suzuki vs. Zen",
    description: "The synthesis: a measured denominator, five families of alteration, and the controls showing the divergences were choices by a translator who could render the same terms faithfully.",
    activeNav: "Findings",
    bodyClass: "page-findings",
    main,
  });
}
