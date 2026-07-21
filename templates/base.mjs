// base.mjs: the page shell (<head>, skip-link, header nav, network footer).
import { escapeHtml } from "../lib/util.mjs";

const NAV = [
  { href: "/cases/", label: "Cases" },
  { href: "/appendix/", label: "Appendix" },
  { href: "/fairness/", label: "Fairness" },
  { href: "/findings/", label: "Findings" },
  { href: "/method/", label: "Method" },
  { href: "/sources/", label: "Sources" },
];

// The ReadZen network row (BUILD_PLAN §10): the shared "unified front" footer.
// Same pattern as The Empty Robe and the ReadZen SPA: a small uppercase
// cinnabar label, then ReadZen · The Empty Robe · Suzuki vs. Zen, with the
// current site bold and carrying a "you are here" pill.
function networkRow() {
  return `<nav class="network" aria-label="ReadZen network">
      <span class="net-label">ReadZen network</span>
      <span class="net-links">
        <a href="https://readzen.pages.dev" rel="noopener">ReadZen</a>
        <span class="net-dot" aria-hidden="true">·</span>
        <a href="https://empty-robe.pages.dev" rel="noopener">The Empty Robe</a>
        <span class="net-dot" aria-hidden="true">·</span>
        <span class="net-here"><strong>Suzuki vs. Zen</strong><span class="here-tag">you are here</span></span>
      </span>
    </nav>`;
}

/**
 * Wrap page body content in the full HTML document.
 * NOTE: the surrounding <!doctype html><head>… is emitted here in full because
 * this is a standalone static site (not an embedded artifact).
 */
export function page({ title, description, activeNav, bodyClass = "", main, ogImage }) {
  const navHtml = NAV.map((n) => {
    const active = activeNav === n.label ? ' aria-current="page"' : "";
    return `<a href="${n.href}"${active}>${escapeHtml(n.label)}</a>`;
  }).join("");

  const desc = escapeHtml(description || "D.T. Suzuki's English renderings of Zen texts, compared line-by-line against the primary sources.");
  const og = ogImage ? `\n  <meta property="og:image" content="${escapeHtml(ogImage)}">` : "";

  return `<!doctype html>
<html lang="en" data-theme="">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${desc}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${desc}">
  <meta property="og:type" content="website">${og}
  <link rel="stylesheet" href="/assets/css/site.css">
  <script>
    // Pre-paint theme selection to avoid a flash. Self-contained, no network.
    (function () {
      try {
        var t = localStorage.getItem("svz-theme");
        if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
      } catch (e) {}
    })();
  </script>
</head>
<body class="${bodyClass}">
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="/"><span class="brand-name">Suzuki</span> <span class="brand-vs">vs.</span> <span class="brand-zen">Zen</span></a>
      <nav class="main-nav" aria-label="Primary">${navHtml}</nav>
      <button class="theme-toggle" type="button" aria-label="Toggle light or dark theme" title="Toggle theme" hidden>
        <span class="theme-toggle-icon" aria-hidden="true"></span>
      </button>
    </div>
  </header>
  <main id="main">
${main}
  </main>
  <footer class="site-footer">
    <div class="footer-inner">
      ${networkRow()}
      <p class="footer-note">A comparison instrument: D.T. Suzuki's English renderings set beside the Chinese, the consensus, and line-anchored source witnesses.</p>
      <p class="footer-note">Corrections welcome: raise them on <a href="https://www.reddit.com/r/zen/" rel="noopener">r/zen</a> or open an issue on the <a href="https://github.com/Fabulu/ReadZen/issues" rel="noopener">ReadZen GitHub</a>.</p>
    </div>
  </footer>
  <script src="/assets/js/enhance.js" defer></script>
</body>
</html>`;
}
