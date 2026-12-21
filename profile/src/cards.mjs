// Every card the README shows. Each function returns { file: svgString }.
import { Card, width, fit, wrap, fmt, compact, sparkle, r } from "./svg.mjs";
import { C, MODES, ACCENTS, LANG_COLORS } from "./theme.mjs";

const both = (name, fn) => ({ [`${name}-light`]: fn(MODES.light, "light"), [`${name}-dark`]: fn(MODES.dark, "dark") });
const host = (u) => String(u).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const monthYear = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

// ── Hero ─────────────────────────────────────────────────────────────────────
export function hero(p) {
  const W = 900;
  const [first, ...rest] = p.name.split(" ");
  const lines = [first, rest.join(" ") || ""];
  let size = 104;
  while (size > 56 && Math.max(...lines.map((l) => width(l, size, "D", -2))) > 480) size -= 4;
  const tag = wrap(p.tagline, 15, "B", 470, 2);
  const H = Math.max(440, Math.round(62 + size * 1.85 + 50 + tag.length * 24 + 18 + 30 + 62));
  const c = new Card(W, H, `${p.name}, ${p.headline}`);
  const glow = c.id("glow");
  c.def(`<radialGradient id="${glow}" cx="78%" cy="30%" r="55%"><stop offset="0" stop-color="${C.violet}" stop-opacity=".55"/><stop offset="1" stop-color="${C.violet}" stop-opacity="0"/></radialGradient>`);
  c.add(`<rect x="0" y="0" width="${W}" height="${H}" fill="url(#${glow})"/>`);
  for (let i = 0; i < 5; i++) c.add(`<circle cx="740" cy="210" r="${140 + i * 26}" fill="none" stroke="#FFFFFF" stroke-opacity="${0.12 - i * 0.02}"/>`);
  c.add(`<rect x="610" y="282" width="118" height="118" rx="22" fill="${C.blue}" transform="rotate(-16 669 341)"/>`);
  c.add(`<circle cx="745" cy="205" r="112" fill="${C.lime}"/>`);
  c.add(`<circle cx="905" cy="${H + 5}" r="175" fill="${C.orange}"/>`);
  c.add(sparkle(828, H - 128, 30, C.white));

  c.label_(50, 62, p.website ? host(p.website) : `github.com/${p.handle}`, C.lime);
  c.text(48, 62 + size * 0.95, lines[0], { font: "D", size, fill: C.paper, ls: -2 });
  c.text(48, 62 + size * 1.85, lines[1], { font: "D", size, fill: C.lime, ls: -2 });

  let y = 62 + size * 1.85 + 50;
  c.text(50, y, p.headline, { font: "S", size: 24, fill: C.paper });
  for (const line of tag) { y += 24; c.text(50, y, line, { font: "B", size: 15, fill: "#B9B9C0" }); }

  let x = 50; y += 18;
  for (const chip of p.chips ?? []) {
    const w = c.pill(x, y, chip, { bg: "#26262B", fg: C.paper, font: "S", size: 13, upper: false, h: 30, stroke: "#3A3A41" });
    x += w + 8;
    if (x > 560) break;
  }

  const meta = [p.location, p.website ? host(p.website) : `github.com/${p.handle}`, p.email].filter(Boolean).join("  •  ");
  c.text(50, H - 36, meta, { font: "M", size: 12, fill: "#CFCFD4", ls: 0.6 });

  if (p.availability) {
    const t = p.availability.toUpperCase(), w = width(t, 11, "M", 1) + 40;
    c.pill(W - 40 - w, 40, p.availability, { bg: C.lime, fg: C.ink, dot: C.ink, h: 28 });
  }
  return { hero: c.render({ bg: C.ink }) };
}

// ── Contributions (blue) ─────────────────────────────────────────────────────
export function stats(d) {
  const W = 450, H = 530, c = new Card(W, H, `${fmt(d.allTime)} contributions all time`);
  for (let i = 0; i < 4; i++) c.add(`<circle cx="400" cy="60" r="${50 + i * 22}" fill="none" stroke="#FFFFFF" stroke-opacity=".14"/>`);
  c.label_(34, 52, `Contributions · since ${d.since ?? "—"}`, "#E9E4FF");
  const big = compact(d.allTime);
  let size = 92; while (width(big, size, "D", -3) > 330 && size > 56) size -= 4;
  c.text(30, 138, big, { font: "D", size, fill: C.paper, ls: -3 });
  c.text(34, 176, "contributions, all time", { font: "S", size: 21, fill: C.paper });
  c.text(34, 202, d.last12 != null ? `+${fmt(d.last12)} in the last 12 months` : "counting the last 12 months…", { font: "M", size: 12, fill: "#D8D0FF", ls: 0.4 });
  c.add(sparkle(380, 200, 20, C.lime));

  const max = Math.max(1, ...d.months.map((m) => m.total));
  const peakIdx = d.months.findIndex((m) => m.total === max && max > 1);
  const bw = 24, gap = (W - 68 - bw * 12) / 11;
  d.months.forEach((m, i) => {
    const h = Math.max(8, (m.total / max) * 64), x = 34 + i * (bw + gap);
    c.add(`<rect x="${r(x)}" y="${r(300 - h)}" width="${bw}" height="${r(h)}" rx="5" fill="${i === peakIdx ? C.lime : "#FFFFFF"}" fill-opacity="${i === peakIdx ? 1 : 0.22}"/>`);
    c.text(x + bw / 2, 320, m.label, { font: "M", size: 9, fill: "#D8D0FF", anchor: "middle" });
  });

  const tiles = [["Commits", d.commits], ["Pull requests", d.prs], ["Code reviews", d.reviews], ["Issues", d.issues], ["Stars earned", d.stars], ["Followers", d.followers]];
  tiles.forEach(([label, v], i) => {
    const tw = 122, th = 82, x = 24 + (i % 3) * (tw + 7), y = 340 + Math.floor(i / 3) * (th + 8);
    c.add(`<rect x="${x}" y="${y}" width="${tw}" height="${th}" rx="14" fill="#FFFFFF" fill-opacity=".1"/>`);
    c.label_(x + 14, y + 26, label, "#D8D0FF", { size: 9, ls: 1 });
    c.text(x + 13, y + 64, compact(v), { font: "D", size: 30, fill: C.paper, ls: -1 });
  });
  return { stats: c.render({ bg: C.blue }) };
}

// ── Streak and rhythm (lime) ─────────────────────────────────────────────────
export function activity(d, days) {
  const W = 450, H = 530, c = new Card(W, H, `${d.longest ?? 0}-day longest streak, ${d.personality}`);
  c.add(`<path d="M300 58 q10 -10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="${C.ink}" stroke-opacity=".35" stroke-width="2"/>`);
  c.label_(34, 52, "Streak · last 12 months", C.ink);
  const n = d.longest == null ? "—" : String(d.longest);
  c.text(28, 168, n, { font: "D", size: 120, fill: C.ink, ls: -5 });
  const nx = 28 + width(n, 120, "D", -5) + 22;
  c.text(nx, 112, "days", { font: "D", size: 28, fill: C.ink });
  c.text(nx, 138, "in a row.", { font: "S", size: 18, fill: C.ink });

  const pct = d.activePct ?? 0, cx = 368, cy = 112, rr = 44, circ = 2 * Math.PI * rr;
  c.add(`<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="${C.ink}" stroke-opacity=".15" stroke-width="10"/>`);
  if (pct > 0) c.add(`<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="${C.ink}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${r((pct / 100) * circ)} ${r(circ)}" transform="rotate(-90 ${cx} ${cy})"/>`);
  c.text(cx, cy + 8, d.activePct == null ? "—" : `${pct}%`, { font: "D", size: 22, fill: C.ink, anchor: "middle" });
  c.label_(cx, cy + 74, "Days active", C.ink, { anchor: "middle", size: 9 });

  const pw = width(d.personality, 22, "D") + 36;
  c.add(`<rect x="30" y="206" width="${r(pw)}" height="46" rx="23" fill="${C.ink}"/>`);
  c.text(48, 237, d.personality, { font: "D", size: 22, fill: C.lime });
  c.label_(30 + pw + 14, 220, "Coding personality", C.ink, { size: 9 });
  if (d.activeDays != null) {
    c.text(30 + pw + 14, 238, `active on ${d.activeDays} of the`, { font: "S", size: 12, fill: C.ink });
    c.text(30 + pw + 14, 253, `last ${d.totalDays} days`, { font: "S", size: 12, fill: C.ink });
  }

  // Dot heatmap: one column per week.
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const maxDay = Math.max(1, ...days.map(([, v]) => v));
  const step = Math.min(7.4, (W - 64) / Math.max(1, weeks.length));
  weeks.forEach((w, wi) => w.forEach(([, v], di) => {
    const lvl = v === 0 ? 0.12 : 0.35 + 0.65 * Math.min(1, v / (maxDay * 0.6));
    c.add(`<circle cx="${r(34 + wi * step)}" cy="${r(282 + di * step)}" r="2.6" fill="${C.ink}" fill-opacity="${r(lvl * 100) / 100}"/>`);
  }));

  const wmax = Math.max(1, ...d.weekday.map((w) => w.total));
  d.weekday.forEach((w, i) => {
    const bw = 46, gap = (W - 68 - bw * 7) / 6, x = 34 + i * (bw + gap);
    const h = Math.max(10, (w.total / wmax) * 120);
    c.add(`<rect x="${r(x)}" y="${r(478 - h)}" width="${bw}" height="${r(h)}" rx="6" fill="${C.ink}" fill-opacity="${w.peak ? 1 : 0.22}"/>`);
    c.text(x + bw / 2, 498, w.label, { font: "M", size: 10, fill: C.ink, anchor: "middle" });
  });
  return { activity: c.render({ bg: C.lime }) };
}

// ── Languages (violet) ───────────────────────────────────────────────────────
export function languages(d) {
  const W = 900, H = 250, c = new Card(W, H, `Top language: ${d.languages[0]?.name ?? "—"}`);
  c.label_(40, 50, `Languages · by code size across ${d.repoCount} public repos`, "#E6DEFF");
  const top = d.languages[0];
  c.text(38, 104, top ? `Mostly ${top.name}.` : "Languages", { font: "D", size: 44, fill: C.paper, ls: -1 });
  if (top) c.text(W - 40, 104, `${Math.round(top.pct)}%`, { font: "D", size: 44, fill: C.lime, anchor: "end", ls: -1 });

  const bx = 40, bw = W - 80, by = 130, bh = 22, clip = c.id("bar");
  c.def(`<clipPath id="${clip}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="11"/></clipPath>`);
  c.add(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="11" fill="#FFFFFF" fill-opacity=".15"/>`);
  c.add(`<g clip-path="url(#${clip})">`);
  let x = bx;
  for (const l of d.languages) {
    const w = (l.pct / 100) * bw;
    c.add(`<rect x="${r(x)}" y="${by}" width="${r(w + 0.5)}" height="${bh}" fill="${l.color}"/>`);
    x += w;
  }
  c.add(`</g>`);

  let lx = 40, ly = 192;
  for (const l of d.languages) {
    const label = `${l.name} ${l.pct < 1 ? "<1" : Math.round(l.pct)}%`;
    const w = width(label, 13, "S") + 34;
    if (lx + w > W - 40) { lx = 40; ly += 26; }
    c.add(`<circle cx="${lx + 6}" cy="${ly - 5}" r="6" fill="${l.color}" stroke="#FFFFFF" stroke-opacity=".5"/>`);
    c.text(lx + 18, ly, label, { font: "S", size: 13, fill: C.paper });
    lx += w;
  }
  return { languages: c.render({ bg: C.violet }) };
}

// ── Per-year history (pink) ──────────────────────────────────────────────────
export function history(d) {
  const W = 450, H = 420, c = new Card(W, H, `Contributions per year since ${d.since ?? ""}`);
  const ys = d.years.length ? d.years : [{ year: new Date().getUTCFullYear(), total: 0 }];
  const best = ys.reduce((a, y) => (y.total > a.total ? y : a), ys[0]);
  c.label_(34, 52, "Contributions per year", C.ink);
  c.text(30, 132, d.years.length ? compact(best.total) : "—", { font: "D", size: 76, fill: C.ink, ls: -3 });
  c.text(34, 164, d.years.length ? `in ${best.year}, the busiest year so far` : "waiting for the first sync", { font: "S", size: 15, fill: C.ink });

  const max = Math.max(1, ...ys.map((y) => y.total));
  const n = ys.length, area = W - 68, gap = n > 10 ? 6 : 10, bw = (area - gap * (n - 1)) / n;
  ys.forEach((y, i) => {
    const h = Math.max(6, (y.total / max) * 170), x = 34 + i * (bw + gap);
    c.add(`<rect x="${r(x)}" y="${r(362 - h)}" width="${r(bw)}" height="${r(h)}" rx="${Math.min(6, bw / 3)}" fill="${C.ink}" fill-opacity="${y === best ? 1 : 0.25}"/>`);
    if (n <= 8 || i % Math.ceil(n / 7) === 0 || i === n - 1) c.text(x + bw / 2, 386, `’${String(y.year).slice(2)}`, { font: "M", size: 10, fill: C.ink, anchor: "middle" });
  });
  c.add(`<line x1="34" y1="368" x2="${W - 34}" y2="368" stroke="${C.ink}" stroke-opacity=".3"/>`);
  return { history: c.render({ bg: C.pink }) };
}

// ── Open source (orange) ─────────────────────────────────────────────────────
export function oss(d) {
  const W = 450, H = 420, c = new Card(W, H, `${fmt(d.stars)} stars across ${d.repoCount} public repos`);
  c.add(`<circle cx="420" cy="70" r="70" fill="${C.ink}" fill-opacity=".1"/>`);
  c.add(sparkle(392, 92, 24, C.paper));
  c.label_(34, 52, "Open source", C.ink);
  c.text(30, 132, compact(d.stars), { font: "D", size: 76, fill: C.ink, ls: -3 });
  c.text(34, 164, `stars earned across ${d.repoCount} public repos`, { font: "S", size: 15, fill: C.ink });

  const tiles = [["Forks", d.forks], ["Merged PRs", d.mergedPRs], ["Followers", d.followers]];
  tiles.forEach(([label, v], i) => {
    const tw = 122, x = 24 + i * (tw + 7), y = 192;
    c.add(`<rect x="${x}" y="${y}" width="${tw}" height="78" rx="14" fill="${C.ink}" fill-opacity=".1"/>`);
    c.label_(x + 14, y + 25, label, C.ink, { size: 9, ls: 1 });
    c.text(x + 13, y + 61, compact(v), { font: "D", size: 28, fill: C.ink, ls: -1 });
  });

  const topRepo = [...Object.values(d.byName)].sort((a, b) => b.stars - a.stars)[0];
  if (topRepo) {
    c.add(`<rect x="24" y="284" width="${W - 48}" height="106" rx="16" fill="${C.ink}"/>`);
    c.label_(44, 314, "Most starred", C.orange, { size: 9 });
    c.text(44, 348, fit(topRepo.name, 24, "D", 280), { font: "D", size: 24, fill: C.paper });
    c.text(44, 374, fit(topRepo.description ?? "", 12, "B", 300), { font: "B", size: 12, fill: "#B9B9C0" });
    c.text(W - 44, 352, `★ ${fmt(topRepo.stars)}`, { font: "D", size: 26, fill: C.orange, anchor: "end" });
  }
  return { oss: c.render({ bg: C.orange }) };
}

// ── Neutral cards (light + dark) ─────────────────────────────────────────────
export function now(p) {
  return both("now", (m, mode) => {
    const items = p.now ?? [];
    const W = 900, H = 152 + items.length * 46, c = new Card(W, H, "What I'm doing now");
    c.label_(40, 50, "Now", m.muted);
    c.text(W - 40, 50, monthYear(new Date().toISOString()), { font: "M", size: 11, fill: m.muted, anchor: "end", ls: 1 });
    c.text(38, 92, "What I'm doing now", { font: "D", size: 30, fill: m.fg, ls: -0.5 });
    items.forEach((t, i) => {
      const y = 128 + i * 46;
      c.add(`<rect x="40" y="${y - 2}" width="${W - 80}" height="1" fill="${m.line}"/>`);
      c.add(`<circle cx="56" cy="${y + 22}" r="13" fill="${ACCENTS[i % ACCENTS.length]}"/>`);
      c.text(56, y + 26, String(i + 1).padStart(2, "0"), { font: "M", size: 10, fill: C.ink, anchor: "middle" });
      c.text(82, y + 27, fit(t, 16, "S", W - 140), { font: "S", size: 16, fill: m.fg });
    });
    return c.render({ bg: m.bg, stroke: m.stroke });
  });
}

export function header(slug, title, note) {
  return both(`h-${slug}`, (m) => {
    const W = 900, H = 96, c = new Card(W, H, title);
    c.text(38, 62, title, { font: "D", size: 32, fill: m.fg, ls: -0.8 });
    if (note) c.text(W - 92, 58, note, { font: "M", size: 11, fill: m.muted, anchor: "end", ls: 1, upper: true });
    c.add(`<circle cx="${W - 56}" cy="${H / 2}" r="20" fill="${m.accent}"/>`);
    c.add(`<path d="M${W - 63} ${H / 2 + 7} L${W - 49} ${H / 2 - 7} M${W - 60} ${H / 2 - 7} H${W - 49} V${H / 2 + 4}" stroke="${mode(m)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
    return c.render({ bg: m.bg, stroke: m.stroke, radius: 24 });
  });
}
const mode = (m) => (m === MODES.dark ? C.ink : C.paper);

export function project(f, repo, i, W = 300) {
  return both(`project-${slugify(f.repo ?? f.title)}`, (m) => {
    const H = 236, c = new Card(W, H, `${f.title}: ${f.blurb}`);
    const accent = ACCENTS[i % ACCENTS.length];
    c.add(`<circle cx="${W - 30}" cy="30" r="64" fill="${accent}" fill-opacity="${m === MODES.dark ? 0.16 : 0.28}"/>`);
    c.add(`<rect x="26" y="26" width="44" height="44" rx="12" fill="${accent}"/>`);
    c.text(48, 56, f.title[0].toUpperCase(), { font: "D", size: 24, fill: C.ink, anchor: "middle" });
    if (f.client) c.label_(84, 44, fit(f.client, 10, "M", W - 120, 1.4), m.muted, { size: 10 });
    if (f.period) c.text(84, 62, f.period, { font: "M", size: 10, fill: m.fg, ls: 0.6 });
    c.text(26, 106, fit(f.title, 20, "D", W - 52), { font: "D", size: 20, fill: m.fg, ls: -0.3 });
    wrap(f.blurb, 13, "B", W - 52, 3).forEach((l, k) => c.text(26, 132 + k * 19, l, { font: "B", size: 13, fill: m.muted }));
    c.add(`<rect x="26" y="${H - 52}" width="${W - 52}" height="1" fill="${m.line}"/>`);
    if (repo?.language) {
      c.add(`<circle cx="31" cy="${H - 29}" r="5" fill="${repo.color || LANG_COLORS[repo.language] || "#999"}"/>`);
      c.text(42, H - 25, repo.language, { font: "M", size: 11, fill: m.muted });
    } else if (f.tech?.length) {
      c.text(26, H - 25, f.tech.join(" · "), { font: "M", size: 11, fill: m.muted });
    }
    if (repo) c.text(W - 26, H - 25, `★ ${fmt(repo.stars)}`, { font: "M", size: 11, fill: m.fg, anchor: "end" });
    else if (f.url && !f.period) c.text(W - 26, H - 25, `${host(f.url)} ↗`, { font: "M", size: 11, fill: m.fg, anchor: "end" });
    return c.render({ bg: m.bg, stroke: m.stroke });
  });
}

export function repoCard(repo, i) {
  return both(`repo-${slugify(repo.name)}`, (m) => {
    const W = 300, H = 132, c = new Card(W, H, repo.name);
    const accent = ACCENTS[i % ACCENTS.length];
    c.add(`<rect x="6" y="6" width="6" height="${H - 12}" fill="${accent}"/>`);
    c.text(28, 44, fit(repo.name, 14, "S", W - 56), { font: "S", size: 14, fill: m.fg });
    c.text(28, 68, fit(repo.description ?? "No description yet.", 12, "B", W - 56), { font: "B", size: 12, fill: m.muted });
    if (repo.language) {
      c.add(`<circle cx="33" cy="${H - 34}" r="4.5" fill="${repo.color || LANG_COLORS[repo.language] || "#999"}"/>`);
      c.text(43, H - 30, repo.language, { font: "M", size: 10, fill: m.muted });
    }
    c.text(W - 26, H - 30, `${monthYear(repo.pushedAt)}  ★ ${fmt(repo.stars)}`, { font: "M", size: 10, fill: m.muted, anchor: "end" });
    return c.render({ bg: m.bg, stroke: m.stroke, radius: 22 });
  });
}

export function post(pst, i) {
  return both(`post-${slugify(pst.title).slice(0, 44)}`, (m) => {
    const W = 450, H = 156, c = new Card(W, H, pst.title);
    c.add(`<circle cx="${W - 34}" cy="34" r="8" fill="${ACCENTS[i % ACCENTS.length]}"/>`);
    c.label_(28, 42, `${host(pst.url).split("/")[0]} · ${new Date(pst.date).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}`, m.muted, { size: 10 });
    wrap(pst.title, 18, "D", W - 60, 2).forEach((l, k) => c.text(28, 76 + k * 24, l, { font: "D", size: 18, fill: m.fg, ls: -0.2 }));
    let x = 28;
    for (const t of pst.tags ?? []) {
      const w = c.pill(x, H - 42, t, { bg: m.chip, fg: m.muted, size: 9, h: 20, padX: 9, stroke: m.line });
      x += w + 6;
      if (x > W - 120) break;
    }
    return c.render({ bg: m.bg, stroke: m.stroke, radius: 24 });
  });
}

export function stack(p) {
  return both("stack", (m) => {
    const W = 900, pad = 40, items = p.stack ?? [];
    const rows = [[]]; let x = pad;
    for (const [name, color] of items) {
      const w = width(name, 14, "S") + 42;
      if (x + w > W - pad) { rows.push([]); x = pad; }
      rows.at(-1).push([name, color, x, w]); x += w + 8;
    }
    const H = 96 + rows.length * 44 + 20;
    const c = new Card(W, H, `Tech stack: ${items.map(([n]) => n).join(", ")}`);
    c.label_(40, 50, "Stack", m.muted);
    c.text(38, 86, "Tools I reach for", { font: "D", size: 26, fill: m.fg, ls: -0.4 });
    rows.forEach((row, ri) => row.forEach(([name, color, px, w]) => {
      const y = 108 + ri * 44;
      c.add(`<rect x="${r(px)}" y="${y}" width="${r(w)}" height="34" rx="17" fill="${m.chip}" stroke="${m.line}"/>`);
      c.add(`<circle cx="${r(px + 17)}" cy="${y + 17}" r="6" fill="${color}"/>`);
      c.text(px + 30, y + 22, name, { font: "S", size: 14, fill: m.fg });
    }));
    return c.render({ bg: m.bg, stroke: m.stroke });
  });
}

const SOCIAL = {
  github: ["GitHub", C.ink, C.paper, "GH"],
  x: ["X", "#000000", C.white, "X"],
  hackerrank: ["HackerRank", "#00EA64", C.ink, "HR"],
  email: ["Email", C.orange, C.ink, "@"],
  linkedin: ["LinkedIn", "#0A66C2", C.white, "in"],
  medium: ["Medium", "#000000", C.white, "M"],
  facebook: ["Facebook", "#1877F2", C.white, "f"],
  tryhackme: ["TryHackMe", "#C11111", C.white, "THM"],
  website: ["hafiq.dev", C.lime, C.ink, "↗"],
};

export function social(key, url) {
  const [label, bg, fg, glyph] = SOCIAL[key];
  return both(`social-${key}`, (m) => {
    const W = 225, H = 84, c = new Card(W, H, label);
    const inv = (key === "github" || key === "x" || key === "medium") && m === MODES.dark;
    const ibg = inv ? C.paper : bg, ifg = inv ? C.ink : fg;
    c.add(`<circle cx="44" cy="${H / 2}" r="22" fill="${ibg}"/>`);
    c.text(44, H / 2 + (glyph.length > 2 ? 4 : 6), glyph, { font: "D", size: glyph.length > 2 ? 11 : 17, fill: ifg, anchor: "middle" });
    c.text(78, H / 2 - 2, label, { font: "S", size: 15, fill: m.fg });
    c.text(78, H / 2 + 16, fit(url.startsWith("mailto:") ? url.slice(7) : host(url).replace(/^[^/]+\//, "").replace(/^@/, "") || host(url), 10, "M", W - 100), { font: "M", size: 10, fill: m.muted });
    return c.render({ bg: m.bg, stroke: m.stroke, radius: 36 });
  });
}

export function footer(p) {
  const W = 900, H = 250, c = new Card(W, H, "Let's build something together");
  c.add(`<circle cx="790" cy="230" r="120" fill="${C.ink}" fill-opacity=".08"/>`);
  c.add(sparkle(800, 92, 34, C.ink));
  c.add(sparkle(744, 140, 14, C.ink));
  c.label_(42, 56, `${p.name} · ${p.location}`, C.ink);
  c.text(38, 124, "Let's build something", { font: "D", size: 52, fill: C.ink, ls: -2 });
  c.text(38, 178, "together.", { font: "D", size: 52, fill: C.ink, ls: -2 });
  c.text(42, 214, "Always up for a freelance build, a tricky problem, or a good collaboration.", { font: "S", size: 15, fill: C.ink });
  return { footer: c.render({ bg: C.lime }) };
}

export function cta(key, label, bg, fg) {
  const W = 300, H = 76, c = new Card(W, H, label);
  c.text(30, H / 2 + 7, label, { font: "D", size: 20, fill: fg });
  c.add(`<circle cx="${W - 44}" cy="${H / 2}" r="18" fill="${fg}"/>`);
  c.add(`<path d="M${W - 50} ${H / 2 + 6} L${W - 38} ${H / 2 - 6} M${W - 47} ${H / 2 - 6} H${W - 38} V${H / 2 + 3}" stroke="${bg}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
  return { [`cta-${key}`]: c.render({ bg, radius: 38 }) };
}

export const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ── Career cards ─────────────────────────────────────────────────────────────
export function experience(p) {
  return both("experience", (m) => {
    const items = p.experience ?? [], W = 450, H = 520;
    const years = new Date().getUTCFullYear() - (p.careerStartYear ?? new Date().getUTCFullYear());
    const c = new Card(W, H, `Experience: ${items[0]?.role ?? ""} at ${items[0]?.org ?? ""}`);
    c.label_(34, 52, "Experience", m.muted);
    c.text(30, 124, `${years}`, { font: "D", size: 72, fill: m.fg, ls: -3 });
    const nx = 30 + width(String(years), 72, "D", -3) + 14;
    c.text(nx, 100, "years", { font: "D", size: 24, fill: m.fg });
    c.text(nx, 124, "shipping software", { font: "S", size: 15, fill: m.muted });
    const top = 168, step = 66;
    c.add(`<line x1="44" y1="${top + 6}" x2="44" y2="${top + (items.length - 1) * step + 6}" stroke="${m.line}" stroke-width="2"/>`);
    items.forEach((e, i) => {
      const y = top + i * step;
      c.add(`<circle cx="44" cy="${y + 6}" r="${i === 0 ? 8 : 5}" fill="${i === 0 ? C.orange : m.bg}" stroke="${i === 0 ? C.orange : m.muted}" stroke-width="2"/>`);
      c.text(66, y + 12, fit(e.role, 15, "S", W - 100), { font: "S", size: 15, fill: m.fg });
      c.text(66, y + 32, `${e.org}  ·  ${e.period}`, { font: "M", size: 10, fill: m.muted });
    });
    return c.render({ bg: m.bg, stroke: m.stroke });
  });
}

export function education(p) {
  return both("education", (m) => {
    const W = 450, H = 520, c = new Card(W, H, `Education and ${p.certCount ?? 0} certifications`);
    c.label_(34, 52, "Education & certifications", m.muted);
    let y = 96;
    for (const e of p.education ?? []) {
      c.text(34, y, fit(e.degree, 16, "S", W - 68), { font: "S", size: 16, fill: m.fg });
      c.text(34, y + 22, `${e.school}  ·  ${e.period}`, { font: "M", size: 10, fill: m.muted });
      y += 62;
    }
    c.add(`<rect x="24" y="${y - 10}" width="${W - 48}" height="${H - y - 18}" rx="20" fill="${C.lime}"/>`);
    c.text(42, y + 64, String(p.certCount ?? "—"), { font: "D", size: 72, fill: C.ink, ls: -3 });
    const nx = 42 + width(String(p.certCount ?? "—"), 72, "D", -3) + 14;
    c.text(nx, y + 40, "certifications", { font: "D", size: 22, fill: C.ink });
    c.text(nx, y + 62, "cloud, security, AI, leadership", { font: "S", size: 13, fill: C.ink });
    (p.certs ?? []).slice(0, 3).forEach((t, i) => {
      const cy = y + 100 + i * 40;
      c.add(`<rect x="40" y="${cy}" width="${W - 80}" height="32" rx="16" fill="${C.ink}"/>`);
      c.add(sparkle(60, cy + 16, 7, C.lime));
      c.text(76, cy + 21, fit(t, 13, "S", W - 140), { font: "S", size: 13, fill: C.paper });
    });
    return c.render({ bg: m.bg, stroke: m.stroke });
  });
}

export function clients(p) {
  const k = p.clients ?? {}, W = 900;
  const names = k.names ?? [];
  // lay out client pills first to size the card
  const rows = [[]]; let x = 40;
  for (const n of names) {
    const w = width(n, 14, "S") + 32;
    if (x + w > 560) { rows.push([]); x = 40; }
    rows.at(-1).push([n, x, w]); x += w + 8;
  }
  const H = Math.max(270, 150 + rows.length * 42 + 30);
  const c = new Card(W, H, `${k.headline}: ${names.join(", ")}`);
  c.add(`<circle cx="${W - 60}" cy="${H - 20}" r="150" fill="${C.ink}" fill-opacity=".08"/>`);
  c.label_(40, 52, "Delivered for", C.ink);
  c.text(38, 102, k.headline ?? "", { font: "D", size: 34, fill: C.ink, ls: -1 });
  rows.forEach((row, ri) => row.forEach(([n, px, w]) => {
    const y = 130 + ri * 42;
    c.add(`<rect x="${r(px)}" y="${y}" width="${r(w)}" height="32" rx="16" fill="${C.ink}" fill-opacity=".9"/>`);
    c.text(px + 16, y + 21, n, { font: "S", size: 14, fill: C.paper });
  }));
  (k.stats ?? []).forEach(([v, label], i) => {
    const sx = 590, sy = 126 + i * 76;
    c.text(sx, sy + 40, v, { font: "D", size: 52, fill: C.ink, ls: -2 });
    const lx = sx + width(v, 52, "D", -2) + 12;
    wrap(label, 14, "S", W - 44 - lx, 2).forEach((l, k) => c.text(lx, sy + 22 + k * 18, l, { font: "S", size: 14, fill: C.ink }));
  });
  return { clients: c.render({ bg: C.teal }) };
}
