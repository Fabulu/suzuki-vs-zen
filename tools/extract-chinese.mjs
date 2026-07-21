// extract-chinese.mjs — pull EXACT Chinese spans verbatim from the dossier.
//
// The site's entire thesis is textual fidelity. Chinese is therefore never
// hand-typed into content: it is extracted byte-for-byte from
// CONSOLIDATED_FINDINGS.md by anchoring on ASCII CBETA line-references, then
// written to content/generated/chinese.json. Content files reference these
// spans by key. If an extraction fails, the build fails — we never ship a
// silently-missing or corrupted glyph.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, "..");
const DOSSIER = join(SITE, "..", "CONSOLIDATED_FINDINGS.md");

// Characters we treat as part of a Chinese span: CJK ideographs (+ Ext-A),
// compatibility ideographs, CJK symbols/punctuation (。，、；：『』「」（）〔〕),
// fullwidth forms (！？：), and the horizontal ellipsis …
const CJK = "\\u3400-\\u9FFF\\uF900-\\uFAFF\\u3000-\\u303F\\uFF00-\\uFFEF\\u2026";
const CJK_RE = new RegExp(`[${CJK}]`);

function isCjk(ch) {
  return CJK_RE.test(ch);
}

// Collect the contiguous Chinese run immediately AFTER `marker`, skipping up to
// `skip` leading non-Chinese chars (e.g. " | ", ": ").
function grabAfter(text, marker, skip = 10) {
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  let i = idx + marker.length;
  let skipped = 0;
  while (i < text.length && !isCjk(text[i]) && skipped < skip) { i++; skipped++; }
  let out = "";
  while (i < text.length && isCjk(text[i])) { out += text[i]; i++; }
  return out || null;
}

// Collect the contiguous Chinese run immediately BEFORE `marker`, skipping up to
// `skip` trailing non-Chinese chars.
function grabBefore(text, marker, skip = 10) {
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  let i = idx - 1;
  let skipped = 0;
  while (i >= 0 && !isCjk(text[i]) && skipped < skip) { i--; skipped++; }
  let out = "";
  while (i >= 0 && isCjk(text[i])) { out = text[i] + out; i--; }
  return out || null;
}

function clean(s) {
  if (!s) return s;
  return s.replace(/…+$/g, "").replace(/^…+/g, "").trim();
}

// Read dossier; strip markdown bold markers so **室** becomes 室.
const raw = readFileSync(DOSSIER, "utf8").replace(/\*\*/g, "");

// Extraction specs. `a` = grabAfter(marker); `b` = grabBefore(marker).
const SPECS = [
  // C1 — six-window parable witnesses (dossier table).
  ["c1_w1", "a", "`0683c17`"],
  ["c1_w2", "a", "`0608a02–04`"],
  ["c1_w3", "a", "`0174b19`"],
  ["c1_w4", "a", "`0308a09`"],
  ["c1_w5", "a", "`0256a09`"],
  ["c1_w6", "a", "`0712b19`"],
  ["c1_w7", "a", "`0195b08`"],

  // A1 — no-mind / no-thought witnesses.
  ["a1_hb1", "b", "— T48n2012A `0380a17`"],
  ["a1_hb2", "b", "— T48n2012A `0380b12`"],
  ["a1_sk",  "b", "— T51n2076 `0242b27–28`"],
  ["a1_dh1", "b", "— T47n1998A `0890c25–28`"],
  ["a1_dh2", "b", "— T47n1998A `0890c29–0891a01`"],
  ["a1_hn1", "a", "T48n2008 `0353a11–12`"],
  ["a1_hn2", "a", "`0353a19–20`"],

  // B1 — mirror verse (Shenxiu). Primary witness is the canonical Platform
  // Sūtra (T48n2008, 勿使惹塵埃); the annotated-Platform-Sūtra secondary witness
  // (G155n2590) carries the later-citation 莫使惹塵埃 form as its own span.
  ["b1_verse", "a", "`0348b24`"],
  ["b1_verse_g155", "b", "— verified verbatim at B17n0093"],

  // D1 — answering verse (Huineng).
  ["d1_verse", "b", "— B17n0093 `2671`"],

  // E1 — dry shit-stick witnesses.
  ["e1_yunmen",    "a", "`0295c06–07`"],
  ["e1_linji",     "a", "`0496c13`"],
  ["e1_deshan",    "a", "`0143b02–03`"],
  ["e1_yunmen2",   "a", "`0549b07–08`"],
  ["e1_zhongfeng", "a", "`0798a15–16`"],

  // Fairness — faithful renderings.
  ["f_bcr57",   "a", "`0651a02`"],
  ["f_cypress", "b", "→ \"The cypress"],
  ["f_donkey",  "a", "`0497c11`"],
  ["f_benlai",  "b", "→ \"From the first"],

  // Appendix — minor drift.
  ["ap_xinxin", "b", "→ \"On Believing"],
  ["ap_qingzhou", "b", "— C077n1710 `0814a14`"],
  ["ap_snow",   "b", "— J23nB129 `0364b04`"],
  ["ap_wanxia", "a", "`0363c24`"],
  ["ap_teng",   "a", "`0503a23`"],

  // Exhaustive-run additions (2026-07-21).
  // NEW-1 lilies-of-the-field: the Puming Picture-10 verse, three witnesses.
  ["new1_verse",  "a", "`0652b01–02`"],
  ["new1_verse2", "a", "`0362b12–13`"],
  ["new1_verse3", "a", "`0098c17–18`"],
  // NEW-3 long-whistle-not-a-laugh: the Yaoshan locus + two 長嘯 KWICs.
  ["xiao_narr",    "a", "`0110c09–11`"],
  ["xiao_verse",   "a", "`0110c11–13`"],
  ["xiao_gulin",   "a", "`0271c12–13`"],
  ["xiao_hansong", "a", "`0566c09–10`"],
  // NEW-2 egoism-or-the-posited-i: the Weiguan mondo + parallels + 無我 KWICs.
  ["new2_mondo",  "a", "`0580c16–19`"],
  ["new2_mondo2", "a", "`0698a05–08`"],
  ["new2_pang",   "a", "`0411a11–12`"],
  ["new2_yongjue","a", "`0448a07–08`"],
  // Family-B graft: the 安心 locus (Blue Cliff Record KWIC).
  ["b1_anxin", "a", "`0219b04–05`"],
  // A3 fairness counter-witness: the Śūraṅgama formula.
  ["f_qingjing", "b", "(\"pure and originally so"],
  // A1 fairness counter-witness (re-sweep graft, CTU-010355): the Platform
  // Sūtra abrupt-doctrine sermon, rendered straight in Essays I (1927).
  ["f_dunjiao", "a", "`0350c28–0351a02`"],
];

const out = {};
const missing = [];
for (const [key, mode, marker] of SPECS) {
  const val = clean(mode === "a" ? grabAfter(raw, marker) : grabBefore(raw, marker));
  if (!val) { missing.push(`${key} (marker: ${JSON.stringify(marker)})`); continue; }
  out[key] = val;
}

if (missing.length) {
  console.error("✗ extract-chinese: failed to extract:\n  " + missing.join("\n  "));
  process.exit(1);
}

const target = join(SITE, "content", "generated", "chinese.json");
writeFileSync(target, JSON.stringify(out, null, 2) + "\n", "utf8");
console.log(`✓ extracted ${Object.keys(out).length} Chinese spans → ${target}`);
for (const [k, v] of Object.entries(out)) console.log(`   ${k.padEnd(12)} ${v}`);
