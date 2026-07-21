// content.mjs — load .md content files whose front-matter block is JSON.
//
// Format of every file in content/**:
//   ---
//   { ...JSON front-matter... }
//   ---
//   optional markdown body (currently unused; the model is fully structured)
//
// JSON front-matter is chosen deliberately: the case model has deeply nested
// arrays (witnesses, consensus, gloss) where hand-written YAML is fragile.
// JSON.parse gives us robust, unambiguous parsing with zero dependencies.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export function parseContentFile(path) {
  const raw = readFileSync(path, "utf8").replace(/^﻿/, "");
  if (!raw.startsWith("---")) {
    throw new Error(`Content file missing front-matter fence: ${path}`);
  }
  const end = raw.indexOf("\n---", 3);
  if (end === -1) {
    throw new Error(`Content file has no closing front-matter fence: ${path}`);
  }
  const fmText = raw.slice(3, end).trim();
  const body = raw.slice(end + 4).replace(/^\s*\n/, "");
  let data;
  try {
    data = JSON.parse(fmText);
  } catch (e) {
    throw new Error(`Invalid JSON front-matter in ${path}: ${e.message}`);
  }
  data.__path = path;
  data.__body = body;
  return data;
}

export function loadDir(dir) {
  let files;
  try {
    files = readdirSync(dir);
  } catch {
    return [];
  }
  return files
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => parseContentFile(join(dir, f)));
}

export function loadJson(path) {
  return JSON.parse(readFileSync(path, "utf8").replace(/^﻿/, ""));
}

/**
 * Resolve `cn` reference keys on a content item against the extracted
 * chinese.json map, attaching verbatim source strings. Mutates and returns the
 * item. Throws if a referenced key is absent (never silently drop a witness).
 */
export function resolveChinese(item, map) {
  const need = (key, where) => {
    if (!(key in map)) throw new Error(`Unknown Chinese key "${key}" referenced by ${where} in ${item.__path || item.slug || item.title}`);
    return map[key];
  };
  if (item.source && item.source.cn) item.source.chinese = need(item.source.cn, "source.cn");
  if (Array.isArray(item.witnesses)) {
    item.witnesses.forEach((w, i) => { if (w.cn) w.text = need(w.cn, `witnesses[${i}].cn`); });
  }
  if (Array.isArray(item.witness_blocks)) {
    item.witness_blocks.forEach((b, i) => {
      if (b.source && b.source.cn) b.source.chinese = need(b.source.cn, `witness_blocks[${i}].source.cn`);
    });
  }
  if (item.cn) item.term = need(item.cn, "cn"); // appendix single-term entries
  return item;
}
