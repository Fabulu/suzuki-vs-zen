// components.mjs: reusable render fragments shared across page templates.
import { escapeHtml, renderInline, renderProse, cbetaUrl, splitKwic, highlightKey, citePage } from "../lib/util.mjs";

// Severity ranking (PLAN §2.2). Lower index = higher severity = sorts first.
export const SEVERITY_ORDER = [
  "Image inversion",
  "Doctrinal import",
  "Interpolation",
  "Omission",
  "Factual error",
  "Lexical outlier",
  "Paraphrase drift",
];
export function severityRank(s) {
  const i = SEVERITY_ORDER.indexOf(s);
  return i === -1 ? 999 : i;
}
export function severitySlug(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** A small metadata chip. */
export function chip(label, cls = "") {
  const c = `chip ${cls}`.trim();
  return `<span class="${c}">${escapeHtml(label)}</span>`;
}

/** The two-term micro-confrontation: Suzuki's word ↔ the Chinese character. */
export function microConfrontation(c) {
  const dt = c.disputed_term || {};
  return `<span class="micro">
      <span class="micro-en disputed">${escapeHtml(dt.suzuki || "")}</span>
      <span class="micro-arrow" aria-hidden="true">↔</span>
      <span class="micro-cn">${escapeHtml(dt.chinese || "")}</span>
    </span>`;
}

/** Typographic scoreboard "7–0" (never a chart). */
export function scoreboard(score, { withLabels = true } = {}) {
  if (!score) return "";
  const forN = score.for ?? 0;
  const againstN = score.against ?? 0;
  const labels = withLabels && (score.for_label || score.against_label)
    ? `<span class="score-legend">${escapeHtml(score.for_label || "")} vs. ${escapeHtml(score.against_label || "")}</span>`
    : "";
  return `<span class="scoreboard" aria-label="${forN} witnesses to ${againstN}">
      <span class="score-num">${forN}</span><span class="score-dash">–</span><span class="score-num">${againstN}</span>
    </span>${labels}`;
}

/** A compact case card for the index + landing rows. */
export function caseCard(c) {
  return `<a class="case-card" href="/cases/${escapeHtml(c.slug)}/">
      <span class="card-verdict">${renderInline(c.verdict_short || c.verdict)}</span>
      <span class="card-micro">${microConfrontation(c)}</span>
      <span class="card-meta">
        <span class="chip sev sev-${severitySlug(c.severity)}">${escapeHtml(c.severity)}</span>
        <span class="card-score">${scoreboard(c.score, { withLabels: false })}</span>
      </span>
    </a>`;
}

/** Character-by-character literal gloss tiles. */
export function glossTiles(gloss) {
  if (!gloss || !gloss.length) return "";
  const tiles = gloss.map((g) => `<span class="gloss-tile">
        <span class="gloss-char">${escapeHtml(g.char)}</span>
        <span class="gloss-en">${escapeHtml(g.gloss)}</span>
      </span>`).join("");
  return `<div class="gloss" aria-label="Character-by-character gloss">${tiles}</div>`;
}

/** The signature Confrontation Block: Suzuki (left) vs. Source (right), 1px seam. */
export function confrontationBlock(c, { accent = "cinnabar" } = {}) {
  const s = c.suzuki || {};
  const src = c.source || {};
  const cite = [s.work, s.edition, s.year, citePage(s.page)]
    .filter(Boolean).join(", ");
  // src.key overrides the disputed term for highlighting, so the cinnabar can
  // land on the exact disputed instance (e.g. 有我) inside a longer span.
  const hlKey = src.key || (c.disputed_term || {}).chinese;
  return `<section class="confront confront-${accent}" aria-label="Confrontation">
    <div class="confront-side confront-suzuki">
      <p class="confront-label">D.T. Suzuki</p>
      <blockquote class="suzuki-quote">${renderInline(s.quote)}</blockquote>
      <p class="confront-cite">${renderInline(cite)}</p>
    </div>
    <div class="confront-seam" aria-hidden="true"></div>
    <div class="confront-side confront-source">
      <p class="confront-label">The source</p>
      <blockquote class="source-quote" lang="zh-Hant">${highlightKey(src.chinese, hlKey)}</blockquote>
      ${src.english ? `<p class="source-en">${renderInline(src.english)}</p>` : ""}
      <p class="confront-cite">${escapeHtml(src.locus || "")}${src.locus ? " · " : ""}<a class="anchor-chip" href="${cbetaUrl(src.cbeta_anchor)}" rel="noopener">${escapeHtml(src.cbeta_anchor)}</a></p>
      ${glossTiles(c.gloss)}
    </div>
  </section>`;
}

/** Consensus translator table; Suzuki last, cinnabar, "sole outlier". */
export function consensusTable(c) {
  const rows = c.consensus || [];
  if (!rows.length) {
    if (c.sole_translation) {
      return `<p class="sole-translation">No other published English translation of this exact passage was located; the score below is the primary-source corpus itself.</p>`;
    }
    return "";
  }
  const body = rows.map((r) => {
    const outlier = r.outlier ? " class=\"outlier\"" : "";
    const label = r.outlier ? ` <span class="outlier-tag">sole outlier</span>` : "";
    return `<tr${outlier}>
        <th scope="row">${escapeHtml(r.translator)}${label}</th>
        <td class="consensus-rendering">${r.outlier ? `<span class="disputed">${renderInline(r.rendering)}</span>` : `“${renderInline(r.rendering)}”`}</td>
        <td class="consensus-source">${renderInline(r.source || "")}</td>
      </tr>`;
  }).join("");
  return `<div class="table-scroll"><table class="consensus">
      <thead><tr><th scope="col">Translator</th><th scope="col">Renders it</th><th scope="col">Source</th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>`;
}

/** Return the witnesses actually shown (each must be readable; see gate R). */
export function shownWitnesses(c) {
  return (c.witnesses || []).filter((w) => w.english !== "" && !w.drop);
}

/** The English paired with a witness: its own, or its recension group's. */
export function witnessEnglish(w, all) {
  if (w.english) return w.english;
  if (w.recension) {
    const g = all.find((o) => o.recension === w.recension && o.english);
    if (g) return g.english;
  }
  return "";
}

/**
 * KWIC witness list, keyword vertically aligned down the column, each Chinese
 * line paired with an English rendering. Recension-duplicate witnesses (same
 * sentence across canons) are grouped: their Chinese lines stack, then ONE
 * shared translation is shown, labelled "(same line · N recensions)".
 */
export function kwicList(c) {
  const shown = shownWitnesses(c);
  if (!shown.length) return "";
  const keyChar = (c.disputed_term || {}).chinese;

  // Group consecutive witnesses that share a recension id.
  const groups = [];
  let cur = null;
  shown.forEach((w, idx) => {
    const gid = w.recension || `__one_${idx}`;
    if (!cur || cur.gid !== gid) { cur = { gid, items: [] }; groups.push(cur); }
    cur.items.push(w);
  });

  const cnRow = (w) => {
    const { pre, key, post } = splitKwic(w.text, w.key || keyChar);
    const anchor = w.anchor || `${w.work || ""} ${w.line || ""}`.trim();
    const master = w.master ? `${escapeHtml(w.master)} · ` : "";
    return `<div class="kwic-cn-row">
        <span class="kwic-master">${master}<span class="kwic-work">${escapeHtml(w.work || "")}</span></span>
        <span class="kwic-text" lang="zh-Hant"><span class="kwic-pre">${escapeHtml(pre)}</span><span class="kwic-key">${escapeHtml(key)}</span><span class="kwic-post">${escapeHtml(post)}</span></span>
        <a class="anchor-chip" href="${cbetaUrl(anchor)}" rel="noopener">${escapeHtml(w.line || anchor)}</a>
      </div>`;
  };

  const rows = groups.map((g) => {
    const cn = g.items.map(cnRow).join("");
    const eng = witnessEnglish(g.items[0], shown);
    const label = g.items.length > 1
      ? ` <span class="kwic-en-label">(same line · ${g.items.length} recensions)</span>`
      : "";
    const en = eng ? `<p class="kwic-en">${renderInline(eng)}${label}</p>` : "";
    return `<li class="kwic-row">${cn}${en}</li>`;
  }).join("");

  return `<div class="kwic-scroll"><ol class="kwic">${rows}</ol></div>`;
}
