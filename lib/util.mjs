// util.mjs — shared, dependency-free helpers for the Suzuki vs. Zen generator.
// No external packages: everything here uses Node built-ins only, so the build
// runs offline with zero network access.

/** HTML-escape a raw string for safe interpolation into markup. */
export function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Render a short inline string with a tiny, controlled markdown subset:
 *   {{x}}      -> disputed-term span (the one cinnabar accent)
 *   **x**      -> <strong>
 *   *x*        -> <em>
 *   [t](url)   -> <a> (http/https only)
 * Input is HTML-escaped first; all content is author-controlled.
 */
export function renderInline(raw, { disputedClass = "disputed" } = {}) {
  let s = escapeHtml(raw);
  // Links first (before * handling) — url is already escaped; validate scheme.
  // http(s) and root-relative site paths ("/cases/…") are the only allowed forms.
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, (m, t, url) => {
    const rel = url.startsWith("/") ? "" : ' rel="noopener"';
    return `<a href="${url}"${rel}>${t}</a>`;
  });
  // Disputed term marker.
  s = s.replace(/\{\{([^}]+)\}\}/g, (m, t) => `<span class="${disputedClass}">${t}</span>`);
  // Bold then italic.
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return s;
}

/** Render multi-paragraph prose (blank-line separated) using renderInline per paragraph. */
export function renderProse(raw, opts = {}) {
  if (!raw) return "";
  return String(raw)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${renderInline(p.replace(/\n/g, " "), opts)}</p>`)
    .join("\n");
}

/**
 * Format a citation page locator. Numeric pages take "p." (or "pp." for a
 * range); non-numeric locators ("Essay IV", "ch. I") are printed bare, so we
 * never emit "p. Essay IV". Empty input yields "" so `.filter(Boolean)` drops it.
 */
export function citePage(page) {
  if (!page) return "";
  const s = String(page).trim();
  if (!/^\d/.test(s)) return s;
  return `${/[–—-]/.test(s) ? "pp." : "p."} ${s}`;
}

/** Count words in a prose field, ignoring markdown markers, for the length gate. */
export function countWords(raw) {
  if (!raw) return 0;
  const cleaned = String(raw)
    .replace(/\{\{|\}\}/g, "")
    .replace(/\*/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  const m = cleaned.trim().match(/\S+/g);
  return m ? m.length : 0;
}

/** Strip our markdown markers to plain text (for lint scans / word counts). */
export function toPlainText(raw) {
  if (!raw) return "";
  return String(raw)
    .replace(/\{\{|\}\}/g, "")
    .replace(/\*\*?/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}

/**
 * Build a ReadZen reader deep-link from an anchor like "C078n1720 0683c17".
 * ReadZen's fileId IS the CBETA basename (first token); the second token is the
 * lb line id, which the reader honours via `?scroll=` to open with full reading
 * context and highlight that line (see readzen SPA lib/route.js buildLineLinkHash).
 * We deliberately link to ReadZen, not cbetaonline, so a reader lands on the
 * bilingual reader that can show the passage in English. Link only — no fetch.
 */
export function cbetaUrl(anchor) {
  const parts = String(anchor).trim().split(/\s+/);
  const workId = parts[0] || "";
  // A witness line may be a range ("0608a02–04"); the reader scrolls to a single
  // lb id, so take the start of the range (split on hyphen / en/em dash).
  const line = (parts[1] || "").split(/[-–—]/)[0].trim();
  const base = `https://readzen.pages.dev/#/${encodeURIComponent(workId)}`;
  return line ? `${base}?scroll=${encodeURIComponent(line)}` : base;
}

/**
 * Split a KWIC witness string on the first occurrence of `key` into
 * pre / key / post, so the keyword aligns vertically down the witness list.
 * `text` is verbatim source Chinese; `key` is the single disputed character.
 */
export function splitKwic(text, key) {
  const s = String(text ?? "");
  if (!key) return { pre: s, key: "", post: "" };
  const i = s.indexOf(key);
  if (i === -1) return { pre: s, key: "", post: "" };
  return { pre: s.slice(0, i), key, post: s.slice(i + key.length) };
}

/**
 * HTML-escape `text` and wrap the first occurrence of `key` (the disputed
 * character) in a cinnabar span. If `key` is falsy, returns escaped text only
 * (used by the Fairness page, where agreement is unmarked).
 */
export function highlightKey(text, key, cls = "disputed") {
  const s = String(text ?? "");
  if (!key) return escapeHtml(s);
  const i = s.indexOf(key);
  if (i === -1) return escapeHtml(s);
  return escapeHtml(s.slice(0, i)) + `<span class="${cls}">` + escapeHtml(key) + "</span>" + escapeHtml(s.slice(i + key.length));
}
