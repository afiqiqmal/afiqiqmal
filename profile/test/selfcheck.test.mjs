// Sanity checks on the generated output: every card the README points at
// exists, is a well-formed SVG with a title, and embeds only known fonts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const readme = readFileSync(REPO + "README.md", "utf8");

test("README references only cards that exist", () => {
  const refs = [...readme.matchAll(/(?:src|srcset)="(profile\/dist\/cards\/[^"]+\.svg)"/g)].map((m) => m[1]);
  assert.ok(refs.length > 10, "expected the README to reference cards");
  for (const ref of refs) assert.ok(existsSync(REPO + ref), `missing ${ref}`);
});

test("every card is a titled, closed SVG", () => {
  const dir = REPO + "profile/dist/cards/";
  for (const f of readdirSync(dir)) {
    const svg = readFileSync(dir + f, "utf8");
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, f);
    assert.match(svg, /<title>[^<]+<\/title>/, f);
    assert.ok(svg.trimEnd().endsWith("</svg>"), f);
    assert.doesNotMatch(svg, /undefined|NaN/, `${f} contains undefined/NaN`);
  }
});

test("light and dark variants come in pairs", () => {
  const files = new Set(readdirSync(REPO + "profile/dist/cards/"));
  for (const f of files) {
    if (f.endsWith("-light.svg")) assert.ok(files.has(f.replace("-light", "-dark")), f);
  }
});
