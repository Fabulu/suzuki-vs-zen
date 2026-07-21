// validate.mjs — the build-time gates (BUILD_PLAN §7): the nine numbered gates
// plus R (readability), F (source fidelity), F2 (corpus fidelity), and
// E (em-dash ban outside Suzuki quotations). The build FAILS on any
// violation. The site refuses to ship a weak case.
//
// Run standalone:  node validate.mjs
// Or imported by build.mjs, which calls validate() before writing dist/.

import { loadDir, loadJson, parseContentFile, resolveChinese } from "./lib/content.mjs";
import { countWords, toPlainText } from "./lib/util.mjs";
import { shownWitnesses, witnessEnglish } from "./templates/components.mjs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readFileSync } from "node:fs";

// The verbatim source corpus for fidelity gate F2: the dossier + design plan.
export function readDossier(siteRoot) {
  const parts = ["CONSOLIDATED_FINDINGS.md", "PLAN.md", "BUILD_PLAN.md", "MANIFEST.md"];
  return parts.map((p) => {
    try { return readFileSync(join(siteRoot, "..", p), "utf8"); } catch { return ""; }
  }).join("\n");
}

const ROOT = dirname(fileURLToPath(import.meta.url));
const IMPORT_WORDS = ["ego", "egoism", "egoistic", "unconscious", "soul", "godhead", "psyche", "subconscious"];
const IMPORT_RE = new RegExp(`\\b(${IMPORT_WORDS.join("|")})\\b`, "gi");
const PLACEHOLDER_RE = /\b(TODO|TBD|FIXME|PLACEHOLDER|LOREM IPSUM)\b/i;

// Prose fields that count as "our own voice" for the import-word lint (gate 8).
// suzuki.quote and source.chinese and witness text are deliberately excluded.
function caseProse(c) {
  return [c.verdict, c.literal_reading, c.alteration, c.steelman, c.corpus_note, c.score_line,
    ...(c.witness_blocks || []).flatMap((b) => [b.heading, b.note, b.after,
      b.source && b.source.english, b.source && b.source.locus])]
    .filter(Boolean).join("\n\n");
}
function fairnessProse(f) {
  return [f.title, f.note, f.body].filter(Boolean).join("\n\n");
}
function appendixProse(a) {
  return [a.title, a.body].filter(Boolean).join("\n\n");
}

const IDEO_RE = /[㐀-鿿豈-﫿]+/g;
function ideographsOnly(s) {
  return (String(s ?? "").match(IDEO_RE) || []).join("");
}

export function validate({ cases, fairness, appendix, method, sources, findings, allowlist, corpusText = "" }) {
  const errors = [];
  const err = (gate, msg) => errors.push(`[Gate ${gate}] ${msg}`);
  const corpusHan = ideographsOnly(corpusText);

  // ---- Gate 1: Suzuki book/edition/year/page present on every case & fairness item.
  const requireCitation = (item, kind, id) => {
    const s = item.suzuki || {};
    for (const field of ["work", "year", "page"]) {
      if (!s[field] && s[field] !== 0) err(1, `${kind} "${id}" missing suzuki.${field}`);
    }
    // edition: PD works may not need an "edition" label, but a work+year+page is
    // still required; we require an edition string OR an explicit PD marker.
    if (!s.edition && s.copyright !== "public-domain") {
      err(1, `${kind} "${id}" missing suzuki.edition (or a public-domain marker)`);
    }
  };
  cases.forEach((c) => requireCitation(c, "Case", c.slug));
  fairness.forEach((f) => requireCitation(f, "Fairness item", f.slug || f.title));
  cases.forEach((c) => (c.witness_blocks || []).forEach((b, i) =>
    requireCitation(b, "Witness block", `${c.slug} #${i + 1}`)));

  // ---- Gate 2: CBETA anchor on every witness row (and on every case source).
  cases.forEach((c) => {
    if (!c.source || !c.source.cbeta_anchor) err(2, `Case "${c.slug}" source missing cbeta_anchor`);
    (c.witnesses || []).forEach((w, i) => {
      const hasAnchor = w.anchor || (w.work && w.line);
      if (!hasAnchor) err(2, `Case "${c.slug}" witness #${i + 1} missing CBETA anchor (need anchor, or work+line)`);
    });
    (c.witness_blocks || []).forEach((b, i) => {
      if (!b.source || !b.source.cbeta_anchor) err(2, `Case "${c.slug}" witness block #${i + 1} source missing cbeta_anchor`);
    });
  });
  fairness.forEach((f) => {
    if (!f.source || !f.source.cbeta_anchor) err(2, `Fairness item "${f.slug || f.title}" missing cbeta_anchor`);
  });

  // ---- Gate 3: empty consensus row without explicit sole_translation: true.
  cases.forEach((c) => {
    const rows = c.consensus || [];
    if (rows.length === 0 && c.sole_translation !== true) {
      err(3, `Case "${c.slug}" has no consensus rows and no sole_translation:true flag`);
    }
    rows.forEach((r, i) => {
      if (!r.translator || !r.rendering) err(3, `Case "${c.slug}" consensus row #${i + 1} incomplete (translator+rendering required)`);
    });
  });

  // ---- Gate 4: empty/placeholder Steelman; any TODO/TBD anywhere in content.
  cases.forEach((c) => {
    if (!c.steelman || toPlainText(c.steelman).trim().length < 20) {
      err(4, `Case "${c.slug}" has an empty or trivial Steelman`);
    }
  });
  const rawBlobs = [
    ...cases.map((c) => [c.slug, JSON.stringify(c)]),
    ...fairness.map((f) => [f.slug || f.title, JSON.stringify(f)]),
    ...appendix.map((a) => [a.slug || a.title, JSON.stringify(a)]),
    ["method", JSON.stringify(method)],
    ["sources", JSON.stringify(sources)],
    ...(findings ? [["findings", JSON.stringify(findings)]] : []),
  ];
  rawBlobs.forEach(([id, blob]) => {
    if (PLACEHOLDER_RE.test(blob)) err(4, `Placeholder string (TODO/TBD/…) found in content "${id}"`);
  });

  // ---- Gate 5: Alteration section <= 150 words.
  cases.forEach((c) => {
    const n = countWords(c.alteration);
    if (n > 150) err(5, `Case "${c.slug}" Alteration is ${n} words (max 150)`);
  });

  // ---- Gate 6: in-copyright work quoted > 100 words.
  const quoteWordCount = (item) => countWords(item.suzuki && item.suzuki.quote);
  const gate6 = (item, id) => {
    const s = item.suzuki || {};
    if (s.copyright === "in-copyright") {
      const n = quoteWordCount(item);
      if (n > 100) err(6, `"${id}" quotes ${n} words of an in-copyright work (max 100)`);
    }
  };
  [...cases, ...fairness].forEach((item) => gate6(item, item.slug || item.title));
  cases.forEach((c) => (c.witness_blocks || []).forEach((b, i) => gate6(b, `${c.slug} witness block #${i + 1}`)));

  // ---- Gate 7: F-family (lankavatara:true) only under /method/.
  const nonMethod = [...cases, ...fairness, ...appendix];
  nonMethod.forEach((item) => {
    if (item.lankavatara === true) err(7, `"${item.slug || item.title}" is flagged lankavatara:true but is not the method page`);
  });
  (method.lankavatara || []).forEach((f, i) => {
    // structural: they live only here; nothing to reject, but assert they are present.
    if (!f.code || !f.term) err(7, `method Laṅkāvatāra item #${i + 1} incomplete`);
  });

  // ---- Gate 8: import-word lint (from EGO_AUDIT).
  const scanProse = (id, text) => {
    if (!text) return;
    const allowed = new Set((allowlist[id] || []).map((w) => w.toLowerCase()));
    let m;
    IMPORT_RE.lastIndex = 0;
    const plain = toPlainText(text);
    while ((m = IMPORT_RE.exec(plain)) !== null) {
      const word = m[1].toLowerCase();
      if (!allowed.has(word)) {
        err(8, `Import word "${m[1]}" in our prose of "${id}" without a refutation-allowlist entry`);
      }
    }
  };
  cases.forEach((c) => scanProse(c.slug, caseProse(c)));
  fairness.forEach((f) => scanProse("fairness", fairnessProse(f)));
  appendix.forEach((a) => scanProse(a.slug || "appendix", appendixProse(a)));
  // method + sources scanned under their own ids.
  const methodProse = [method.lede,
    ...(method.sections_before || []).map((s) => s.body),
    ...(method.sections_after || []).map((s) => s.body),
    ...(method.lankavatara || []).map((f) => `${f.term}\n${f.body}`),
    method.audit_note && method.audit_note.body,
  ].filter(Boolean).join("\n\n");
  scanProse("method", methodProse);
  const sourcesProse = [sources.lede, sources.corpus, sources.cbeta_license].filter(Boolean).join("\n\n");
  scanProse("sources", sourcesProse);
  if (findings) {
    const findingsProse = [findings.lede,
      ...(findings.sections || []).map((s) => s.body)].filter(Boolean).join("\n\n");
    scanProse("findings", findingsProse);
  }

  // ---- Gate E: em-dash ban in our own voice (ARTICLE_BRIEF hard rule).
  // Em dashes (U+2014) may appear ONLY inside verbatim Suzuki quotations
  // (suzuki.quote, including witness-block quotes). Everything else in the
  // content is our voice, witness renderings and revision notes included.
  // Dossier-extracted Chinese cannot carry U+2014: the extractor's character
  // class excludes it.
  const stripQuotes = (item) => {
    const clone = JSON.parse(JSON.stringify(item));
    if (clone.suzuki) delete clone.suzuki.quote;
    (clone.witness_blocks || []).forEach((b) => { if (b.suzuki) delete b.suzuki.quote; });
    return clone;
  };
  const emScan = (id, obj) => {
    const n = (JSON.stringify(obj).match(/—/g) || []).length;
    if (n) err("E", `${n} em dash(es) in our own voice of "${id}" (allowed only inside suzuki.quote)`);
  };
  cases.forEach((c) => emScan(`case ${c.slug}`, stripQuotes(c)));
  fairness.forEach((f) => emScan(`fairness ${f.slug || f.title}`, stripQuotes(f)));
  appendix.forEach((a) => emScan(`appendix ${a.slug || a.title}`, stripQuotes(a)));
  emScan("method", method);
  emScan("sources", sources);
  if (findings) emScan("findings", findings);

  // ---- Gate 9: every case links a dict entry ID or carries dict_entry:none.
  cases.forEach((c) => {
    const hasDict = (c.dict_entry && c.dict_entry !== "none") || c.dict_entry === "none";
    if (!hasDict) err(9, `Case "${c.slug}" has neither a dict_entry ID nor dict_entry:"none"`);
    if (c.dict_entry && c.dict_entry !== "none" && !(c.links && c.links.dict)) {
      err(9, `Case "${c.slug}" declares dict_entry "${c.dict_entry}" but has no links.dict URL`);
    }
  });

  // ---- Gate R: readability. No user-visible Chinese span may appear without
  // an accompanying English rendering — this is the machine-check that
  // "nobody can read it" is fixed. Covers the confrontation source line AND
  // every shown KWIC witness (recension groups share one translation).
  cases.forEach((c) => {
    if (!c.source || !toPlainText(c.source.english || "").trim()) {
      err("R", `Case "${c.slug}" confrontation source line has no English rendering`);
    }
    const shown = shownWitnesses(c);
    if (!shown.length) err("R", `Case "${c.slug}" has no readable (bilingual) witnesses`);
    shown.forEach((w) => {
      if (!toPlainText(witnessEnglish(w, shown)).trim()) {
        err("R", `Case "${c.slug}" shown witness ${w.work} ${w.line} has no English rendering`);
      }
    });
    (c.witness_blocks || []).forEach((b, i) => {
      if (!b.source || !toPlainText(b.source.english || "").trim()) {
        err("R", `Case "${c.slug}" witness block #${i + 1} source has no English rendering`);
      }
    });
  });

  // ---- Gate F: source-fidelity. Typed key/gloss characters must genuinely
  // occur in the verbatim source span they mark (catches a mistyped glyph).
  cases.forEach((c) => {
    const src = (c.source && c.source.chinese) || "";
    const dt = (c.disputed_term && c.disputed_term.chinese) || "";
    if (dt && !src.includes(dt)) {
      err("F", `Case "${c.slug}" disputed term "${dt}" not found in its verbatim source span`);
    }
    if (c.source && c.source.key && !src.includes(c.source.key)) {
      err("F", `Case "${c.slug}" source highlight key "${c.source.key}" not found in its verbatim source span`);
    }
    (c.gloss || []).forEach((g) => {
      if (g.char && !src.includes(g.char)) {
        err("F", `Case "${c.slug}" gloss char "${g.char}" not found in its verbatim source span`);
      }
    });
    (c.witnesses || []).forEach((w, i) => {
      const key = w.key || dt;
      if (key && w.text && !w.text.includes(key)) {
        err("F", `Case "${c.slug}" witness #${i + 1} keyword "${key}" not found in its verbatim text`);
      }
    });
    (c.witness_blocks || []).forEach((b, i) => {
      const key = b.source && b.source.key;
      const cn = (b.source && b.source.chinese) || "";
      if (key && !cn.includes(key)) {
        err("F", `Case "${c.slug}" witness block #${i + 1} keyword "${key}" not found in its verbatim source span`);
      }
    });
  });

  // ---- Gate F2: corpus fidelity. EVERY Chinese ideograph-run that appears in
  // hand-authored text (not extracted from the dossier) must occur verbatim in
  // the dossier / PLAN. This enforces "transcribe, never retype" for prose too.
  if (corpusHan) {
    const scanHan = (id, text) => {
      const runs = String(text ?? "").match(IDEO_RE) || [];
      for (const run of runs) {
        if (!corpusHan.includes(run)) {
          err("F2", `Chinese run "${run}" in "${id}" is not present verbatim in the dossier/PLAN (possible retype error)`);
        }
      }
    };
    const caseAuthored = (c) => [c.verdict, c.verdict_short, c.score_line, c.literal_reading,
      c.alteration, c.steelman, c.corpus_note, c.suzuki && c.suzuki.quote,
      c.source && c.source.locus, ...(c.gloss || []).map((g) => g.char),
      (c.disputed_term || {}).chinese,
      ...(c.witness_blocks || []).flatMap((b) => [b.heading, b.note, b.after,
        b.suzuki && b.suzuki.quote, b.source && b.source.locus,
        b.source && b.source.english, b.source && b.source.key])].filter(Boolean).join("\n");
    cases.forEach((c) => scanHan(`case:${c.slug}`, caseAuthored(c)));
    fairness.forEach((f) => scanHan(`fairness:${f.slug || f.title}`,
      [f.title, f.note, f.body, f.suzuki && f.suzuki.quote, f.source && f.source.locus].filter(Boolean).join("\n")));
    appendix.forEach((a) => scanHan(`appendix:${a.slug || a.title}`,
      [a.title, a.body, a.attested, a.suzuki_reading, a.suzuki && a.suzuki.quote].filter(Boolean).join("\n")));
    const methodHan = [method.lede,
      ...(method.sections_before || []).map((s) => `${s.heading}\n${s.body}`),
      ...(method.sections_after || []).map((s) => `${s.heading}\n${s.body}`),
      ...(method.lankavatara || []).map((f) => `${f.term}\n${f.body}`),
      method.audit_note && method.audit_note.body].filter(Boolean).join("\n");
    scanHan("method", methodHan);
    const sourcesHan = [sources.lede, sources.corpus, sources.cbeta_license,
      ...(sources.suzuki || []).map((b) => `${b.title} ${b.detail || ""}`),
      ...(sources.translators || []).map((b) => `${b.title} ${b.detail || ""}`),
      ...(sources.corpus_items || []).map((b) => `${b.title} ${b.detail || ""}`)].filter(Boolean).join("\n");
    scanHan("sources", sourcesHan);
    if (findings) {
      const findingsHan = [findings.lede,
        ...(findings.sections || []).map((s) => `${s.heading}\n${s.body}`)].filter(Boolean).join("\n");
      scanHan("findings", findingsHan);
    }
  }

  return errors;
}

// Standalone entry point.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const cases = loadDir(join(ROOT, "content", "cases"));
  const fairness = loadDir(join(ROOT, "content", "fairness"));
  const appendix = loadDir(join(ROOT, "content", "appendix"));
  const method = parseContentFile(join(ROOT, "content", "pages", "method.md"));
  const sources = parseContentFile(join(ROOT, "content", "pages", "sources.md"));
  const findings = parseContentFile(join(ROOT, "content", "pages", "findings.md"));
  const allowlist = loadJson(join(ROOT, "content", "refutation-allowlist.json"));
  const chineseMap = loadJson(join(ROOT, "content", "generated", "chinese.json"));
  [...cases, ...fairness, ...appendix].forEach((it) => resolveChinese(it, chineseMap));
  const corpusText = readDossier(ROOT);
  const errors = validate({ cases, fairness, appendix, method, sources, findings, allowlist, corpusText });
  if (errors.length) {
    console.error(`\n✗ Validation FAILED — ${errors.length} violation(s):\n`);
    errors.forEach((e) => console.error("  " + e));
    process.exit(1);
  }
  console.log("✓ All nine gates passed.");
}
