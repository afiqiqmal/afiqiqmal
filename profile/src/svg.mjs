// Tiny SVG toolkit: escaping, text width estimates, embedded fonts, card frame.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FONT_DIR = fileURLToPath(new URL("../assets/fonts/", import.meta.url));

// Family key -> [css family, file, approximate average advance in em].
// JetBrains Mono is monospaced, so its 0.6em advance is exact.
export const FONTS = {
  D: ["PDisplay", "display-700.woff2", 0.6, 700],
  B: ["PBody", "body-400.woff2", 0.52, 400],
  S: ["PSemi", "body-600.woff2", 0.555, 600],
  M: ["PMono", "mono-500.woff2", 0.6, 500],
};
const FALLBACK = {
  D: "'Space Grotesk',Inter,'Segoe UI',Helvetica,Arial,sans-serif",
  B: "Inter,'Segoe UI',Helvetica,Arial,sans-serif",
  S: "Inter,'Segoe UI',Helvetica,Arial,sans-serif",
  M: "'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace",
};

const fontCache = {};
function fontFace(key) {
  const [family, file] = FONTS[key];
  fontCache[key] ??= readFileSync(FONT_DIR + file).toString("base64");
  return `@font-face{font-family:${family};src:url(data:font/woff2;base64,${fontCache[key]}) format('woff2')}`;
}

export const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Estimated rendered width of `str` in px. */
export function width(str, size, font = "B", ls = 0) {
  const s = String(str);
  let em = 0;
  for (const ch of s) {
    let w = FONTS[font][2];
    if (font !== "M") {
      if (/[ilj.,:;'|!I]/.test(ch) || (ch === "1" && font !== "D")) w *= 0.5;
      else if (/[mwMW@%—]/.test(ch)) w *= 1.45;
      else if (/[A-Z0-9]/.test(ch)) w *= 1.12;
      else if (ch === " ") w *= 0.55;
    }
    em += w;
  }
  return em * size + ls * s.length;
}

/** Truncate to fit maxWidth, adding an ellipsis. */
export function fit(str, size, font, maxW, ls = 0) {
  let s = String(str ?? "");
  if (width(s, size, font, ls) <= maxW) return s;
  while (s.length > 1 && width(s + "…", size, font, ls) > maxW) s = s.slice(0, -1);
  return s.trimEnd() + "…";
}

/** Greedy word wrap into at most `lines` lines. */
export function wrap(str, size, font, maxW, lines = 2) {
  const words = String(str ?? "").split(/\s+/).filter(Boolean);
  const out = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (width(next, size, font) <= maxW || !cur) cur = next;
    else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  if (out.length > lines) {
    const kept = out.slice(0, lines);
    kept[lines - 1] = fit(out.slice(lines - 1).join(" ") + " …", size, font, maxW);
    return kept;
  }
  return out;
}

export const fmt = (n) => (n == null || Number.isNaN(n) ? "—" : Number(n).toLocaleString("en-US"));

export function compact(n) {
  if (n == null) return "—";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e4) return Math.round(n / 1e3) + "k";
  return fmt(n);
}

/**
 * Collects markup for one card and records which fonts it used, so each
 * SVG embeds only the faces it needs.
 */
export class Card {
  constructor(w, h, label) {
    this.w = w; this.h = h; this.label = label;
    this.parts = []; this.defs = []; this.used = new Set(); this.ids = 0;
  }
  id(p = "g") { return `${p}${++this.ids}`; }
  add(...s) { this.parts.push(...s); return this; }
  def(s) { this.defs.push(s); return this; }

  text(x, y, str, { font = "B", size = 14, fill = "#fff", anchor = "start", ls = 0, opacity, upper = false, extra = "" } = {}) {
    this.used.add(font);
    const t = upper ? String(str).toUpperCase() : str;
    const op = opacity != null ? ` fill-opacity="${opacity}"` : "";
    const spacing = ls ? ` letter-spacing="${ls}"` : "";
    const a = anchor !== "start" ? ` text-anchor="${anchor}"` : "";
    this.parts.push(`<text x="${r(x)}" y="${r(y)}" class="${font}" font-size="${size}" fill="${fill}"${op}${spacing}${a}${extra}>${esc(t)}</text>`);
    return this;
  }

  /** Small upper-case mono label, the card "eyebrow". */
  label_(x, y, str, fill, opts = {}) {
    return this.text(x, y, str, { font: "M", size: 11, fill, ls: 1.4, upper: true, ...opts });
  }

  /** Rounded pill with mono text; returns its width. */
  pill(x, y, str, { bg, fg, size = 11, h = 26, font = "M", upper = true, dot, padX = 12, stroke } = {}) {
    const t = upper ? String(str).toUpperCase() : String(str);
    const ls = font === "M" ? 1 : 0;
    const dotW = dot ? 14 : 0;
    const w = width(t, size, font, ls) + padX * 2 + dotW;
    const s = stroke ? ` stroke="${stroke}" stroke-width="1"` : "";
    this.add(`<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${h}" rx="${h / 2}" fill="${bg}"${s}/>`);
    if (dot) this.add(`<circle cx="${r(x + padX + 3)}" cy="${r(y + h / 2)}" r="3.5" fill="${dot}"/>`);
    this.text(x + padX + dotW, y + h / 2 + size * 0.36, t, { font, size, fill: fg, ls });
    return w;
  }

  render({ bg, radius = 28, inset = 6, stroke } = {}) {
    const fam = Object.fromEntries(Object.keys(FONTS).map((k) => [k, `font-family:${FONTS[k][0]},${FALLBACK[k]};font-weight:${FONTS[k][3]}`]));
    const css = [...this.used].map((k) => `${fontFace(k)}.${k}{${fam[k]}}`).join("");
    const clip = this.id("clip");
    const iw = this.w - inset * 2, ih = this.h - inset * 2;
    const s = stroke ? ` stroke="${stroke}" stroke-width="1"` : "";
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(this.label)}">`,
      `<title>${esc(this.label)}</title>`,
      `<style>${css}text{font-kerning:normal}</style>`,
      `<defs><clipPath id="${clip}"><rect x="${inset}" y="${inset}" width="${iw}" height="${ih}" rx="${radius}"/></clipPath>${this.defs.join("")}</defs>`,
      `<g clip-path="url(#${clip})"><rect x="${inset}" y="${inset}" width="${iw}" height="${ih}" fill="${bg}"/>`,
      ...this.parts,
      `</g>`,
      stroke ? `<rect x="${inset + 0.5}" y="${inset + 0.5}" width="${iw - 1}" height="${ih - 1}" rx="${radius}" fill="none"${s}/>` : "",
      `</svg>`,
    ].join("\n");
  }
}

export const r = (n) => Math.round(n * 10) / 10;

/** Four-point sparkle centred at (cx, cy). */
export function sparkle(cx, cy, size, fill) {
  const s = size, k = size * 0.18;
  return `<path d="M${cx} ${cy - s} Q${cx + k} ${cy - k} ${cx + s} ${cy} Q${cx + k} ${cy + k} ${cx} ${cy + s} Q${cx - k} ${cy + k} ${cx - s} ${cy} Q${cx - k} ${cy - k} ${cx} ${cy - s}Z" fill="${fill}"/>`;
}
