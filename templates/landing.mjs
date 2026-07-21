// landing.mjs: the landing page (BUILD_PLAN §3.1 / IA §3).
import { escapeHtml, renderInline, citePage } from "../lib/util.mjs";
import { page } from "./base.mjs";
import { caseCard, scoreboard } from "./components.mjs";

/**
 * The one signature motion: "a cage with six windows" resolves to
 * "a room with six windows" while 室 stands unmoving. JS-off and
 * prefers-reduced-motion both fall back to a static before/after (CSS).
 */
function hero(flagship) {
  const s = flagship.suzuki || {};
  const cite = [s.work, s.edition, s.year, citePage(s.page)].filter(Boolean).join(", ");
  return `<section class="hero" aria-label="The flagship case">
    <div class="hero-resolve" data-resolve>
      <p class="hero-line">
        <span class="hero-en">a
          <span class="resolve-word">
            <span class="resolve-from disputed">cage</span><span class="resolve-to">room</span>
          </span>
          with six windows</span>
      </p>
      <p class="hero-cn" lang="zh-Hant"><span class="hero-char">室</span><span class="hero-char-gloss">a room</span></p>
      <button class="hero-replay" type="button" hidden>Replay</button>
    </div>
    <div class="hero-caption">
      <p class="hero-score">${scoreboard(flagship.score)}</p>
      <p class="hero-say">Every primary source says <strong>room</strong>. Suzuki wrote <span class="disputed">cage</span>. Here they are.</p>
      <p class="hero-cite">D.T. Suzuki, ${renderInline(cite)}</p>
      <p class="hero-cta"><a class="btn" href="/cases/${escapeHtml(flagship.slug)}/">Read the flagship case →</a></p>
    </div>
  </section>`;
}

export function renderLanding({ flagship, flagships, scoreTotals }) {
  const cards = flagships.map(caseCard).join("\n");

  const main = `    <section class="landing-head">
      <h1 class="landing-title"><span>Suzuki</span> <span class="vs">vs.</span> <span>Zen</span></h1>
      <p class="framing">D.T. Suzuki's English renderings of Zen texts, set line by line against the primary sources, with every claim checkable.</p>
    </section>

    ${hero(flagship)}

    <section class="scoreboard-strip" aria-label="Scoreboard">
      <div class="strip-inner">
        <p class="strip-figure"><span class="strip-num">${scoreTotals.witnesses}</span><span class="strip-label">line-anchored source witnesses, each opening in the ReadZen reader</span></p>
        <p class="strip-figure"><span class="strip-num">${scoreTotals.against}</span><span class="strip-label">that support Suzuki's disputed reading, in any case</span></p>
        <p class="strip-figure"><span class="strip-num">${scoreTotals.cases}</span><span class="strip-label">case pages, each fully evidenced</span></p>
      </div>
    </section>

    <section class="landing-cases">
      <h2>The flagship cases</h2>
      <div class="card-grid">
        ${cards}
      </div>
      <p class="see-all"><a href="/cases/">See all cases and the full scoreboard →</a></p>
    </section>

    <section class="what-this-is">
      <h2>What this site is</h2>
      <p>This is a comparison instrument, not a polemic. For each disputed rendering it shows three things in a fixed order: Suzuki's English, the Chinese it renders, and what the change does to the meaning. The evidence always sits above the interpretation; structurally, the receipts are longer than the argument.</p>
      <p>The witnesses come from an evidence-first Zen dictionary built from named-master citations in the CBETA corpus. Every Chinese line is verbatim and line-anchored, so you can open it in ReadZen and read it yourself. Nothing here asks for your trust; it asks you to check the line.</p>
      <p>And the standard is symmetric. The same dictionary was audited for the very words we flag in Suzuki: “ego,” “the Unconscious,” “soul,” “Godhead.” It holds the line it asks him to hold. Where Suzuki renders a passage faithfully (and most of the time he does) we say so, prominently.</p>
    </section>

    <section class="fairness-band">
      <p><strong>Every detected translated passage was checked: 11,423 candidates enumerated across Suzuki's collected Chan-relevant works, about 3,100 of them with a checkable Chinese Zen source.</strong> Roughly 90% of that checkable set is faithful; the documented alterations are the concentrated remainder. (Detector recall was independently audited at 98.4%; the declared holes are on the <a href="/method/">method page</a>.) Read <a href="/fairness/">the ones he got right</a> beside the ones he didn't. That pairing is the honest way to read this whole site.</p>
    </section>

    <section class="landing-findings">
      <p class="see-all"><a href="/findings/">Read the synthesis: what we found, on one page →</a></p>
    </section>`;

  return page({
    title: "Suzuki vs. Zen: translations, checked",
    description: "D.T. Suzuki's English renderings of Zen texts, compared line-by-line against the primary sources, with every claim checkable.",
    activeNav: null,
    bodyClass: "page-landing",
    main,
  });
}
