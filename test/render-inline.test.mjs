// render-inline.test.mjs — the tiny inline-markdown renderer that every
// template runs author prose through. Locks in the link-scheme allowlist
// (root-relative + http(s) only), the disputed-term span, bold/italic, and the
// em-dash passthrough (renderInline never rewrites em dashes; Gate E polices
// where they may appear, not this function).

import { test } from "node:test";
import assert from "node:assert/strict";
import { renderInline } from "../lib/util.mjs";

test("root-relative links render as anchors with no rel attribute", () => {
  const out = renderInline("see [the cases](/cases/foo)");
  assert.equal(out, 'see <a href="/cases/foo">the cases</a>');
});

test("http(s) links render as anchors carrying rel=noopener", () => {
  const out = renderInline("[ReadZen](https://readzen.pages.dev)");
  assert.equal(out, '<a href="https://readzen.pages.dev" rel="noopener">ReadZen</a>');
});

test("non-http, non-root link schemes are NOT turned into anchors", () => {
  const out = renderInline("[x](javascript:alert(1))");
  assert.ok(!out.includes("<a "), `dangerous scheme became an anchor: ${out}`);
});

test("disputed-term markers become a disputed span", () => {
  assert.equal(renderInline("{{室}}"), '<span class="disputed">室</span>');
});

test("disputed-term span honours a custom class option", () => {
  assert.equal(renderInline("{{室}}", { disputedClass: "agree" }), '<span class="agree">室</span>');
});

test("bold and italic render as strong and em", () => {
  assert.equal(renderInline("**room**"), "<strong>room</strong>");
  assert.equal(renderInline("*cage*"), "<em>cage</em>");
});

test("em dashes pass through unchanged (Gate E governs them, not renderInline)", () => {
  const out = renderInline("a room — never a cage");
  assert.ok(out.includes("—"), `em dash was altered: ${out}`);
});

test("raw HTML in prose is escaped before markdown is applied", () => {
  const out = renderInline("a <script> & **bold**");
  assert.ok(out.includes("&lt;script&gt;"), "angle brackets were not escaped");
  assert.ok(out.includes("&amp;"), "ampersand was not escaped");
  assert.ok(out.includes("<strong>bold</strong>"), "bold marker did not render");
});
