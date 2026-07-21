// gates.test.mjs — unit tests for the exhaustive-run validation gates that
// have no other coverage: Gate E (em-dash ban outside quotations), Gate 8
// (import-word lint), and Gate F2 (Chinese verbatim-in-dossier fidelity).
//
// Strategy: call validate() with a hand-built fixture that isolates ONE field,
// then filter the returned errors down to the gate under test. Other gates may
// also fire on the sparse fixture; we assert only on the gate we are probing.

import { test } from "node:test";
import assert from "node:assert/strict";
import { validate } from "../validate.mjs";

// A blank, gate-agnostic input; each test overrides only what it needs.
function run({ cases = [], fairness = [], appendix = [], method = {}, sources = {},
  findings = undefined, allowlist = {}, corpusText = "" } = {}) {
  return validate({ cases, fairness, appendix, method, sources, findings, allowlist, corpusText });
}
const gate = (errors, tag) => errors.filter((e) => e.includes(`[Gate ${tag}]`));

// A minimal case skeleton with NO em dash and NO import word anywhere, so any
// gate hit comes strictly from the field the test injects.
function baseCase(overrides = {}) {
  return { slug: "fixture", verdict: "plain verdict", suzuki: {}, ...overrides };
}

// ---- Gate E: em-dash ban ----------------------------------------------------

test("Gate E trips on an em dash in our own voice (verdict)", () => {
  const c = baseCase({ verdict: "a room — not a cage" });
  const errs = gate(run({ cases: [c] }), "E");
  assert.equal(errs.length, 1, `expected one Gate E error, got: ${JSON.stringify(errs)}`);
  assert.match(errs[0], /case fixture/);
});

test("Gate E does NOT trip on an em dash inside suzuki.quote", () => {
  const c = baseCase({ suzuki: { quote: "It is like a cage — with six windows" } });
  assert.equal(gate(run({ cases: [c] }), "E").length, 0);
});

test("Gate E does NOT trip on an em dash inside a witness-block quote", () => {
  const c = baseCase({
    witness_blocks: [{ suzuki: { quote: "a long whistle — not a laugh" } }],
  });
  assert.equal(gate(run({ cases: [c] }), "E").length, 0);
});

// ---- Gate 8: import-word lint ----------------------------------------------

test("Gate 8 trips on an import word in our prose without an allowlist entry", () => {
  const c = baseCase({ slug: "x", verdict: "this reading imports egoism" });
  const errs = gate(run({ cases: [c] }), "8");
  assert.equal(errs.length, 1, `expected one Gate 8 error, got: ${JSON.stringify(errs)}`);
  assert.match(errs[0], /egoism/i);
});

test('Gate 8 trips on "the Unconscious" and "soul" in our prose too', () => {
  const c1 = baseCase({ slug: "u", literal_reading: "he calls it the Unconscious" });
  const c2 = baseCase({ slug: "s", alteration: "the soul is imported here" });
  assert.equal(gate(run({ cases: [c1] }), "8").length, 1);
  assert.equal(gate(run({ cases: [c2] }), "8").length, 1);
});

test("Gate 8 does NOT trip on an import word inside suzuki.quote", () => {
  // suzuki.quote is Suzuki's own voice; caseProse deliberately excludes it.
  const c = baseCase({ slug: "x", suzuki: { quote: "the Unconscious answers at every gate" } });
  assert.equal(gate(run({ cases: [c] }), "8").length, 0);
});

test("Gate 8 does NOT trip when the case+word is on the refutation allowlist", () => {
  const c = baseCase({ slug: "egoism-or-the-posited-i", verdict: "Suzuki writes egoism here" });
  const allowlist = { "egoism-or-the-posited-i": ["egoism"] };
  assert.equal(gate(run({ cases: [c], allowlist }), "8").length, 0);
});

// ---- Gate F2: Chinese verbatim-in-dossier fidelity --------------------------

test("Gate F2 trips on a hand-authored Chinese run absent from the dossier", () => {
  // corpusText is the stand-in dossier; the authored run 龍樹菩薩 is not in it.
  const corpusText = "室有六窓 無心 有我";
  const c = baseCase({ slug: "z", corpus_note: "here is 龍樹菩薩 retyped" });
  const errs = gate(run({ cases: [c], corpusText }), "F2");
  assert.equal(errs.length, 1, `expected one Gate F2 error, got: ${JSON.stringify(errs)}`);
  assert.match(errs[0], /龍樹菩薩/);
});

test("Gate F2 does NOT trip when every authored Chinese run is present verbatim", () => {
  const corpusText = "室有六窓 無心 有我";
  const c = baseCase({ slug: "z", corpus_note: "the parable 室有六窓 with 無心" });
  assert.equal(gate(run({ cases: [c], corpusText }), "F2").length, 0);
});

test("Gate F2 is inert when there is no corpus text to check against", () => {
  const c = baseCase({ slug: "z", corpus_note: "室有六窓" });
  assert.equal(gate(run({ cases: [c], corpusText: "" }), "F2").length, 0);
});
