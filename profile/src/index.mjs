// Entry point: collect stats, render every card, then rebuild README.md.
//   GH_TOKEN=... node src/index.mjs     refresh from GitHub, then render
//   node src/index.mjs                  render from the cached data/stats.json
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { collect, feedPosts } from "./github.mjs";
import { derive } from "./derive.mjs";
import * as K from "./cards.mjs";
import { C } from "./theme.mjs";
import { esc } from "./svg.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const REPO = fileURLToPath(new URL("../../", import.meta.url));
const DIST = ROOT + "dist/cards/";
const STATS = ROOT + "data/stats.json";
const CARDS = "profile/dist/cards";

const profile = JSON.parse(readFileSync(ROOT + "data/profile.json", "utf8"));
let stats = existsSync(STATS) ? JSON.parse(readFileSync(STATS, "utf8")) : { repos: [] };

const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
if (token && !process.argv.includes("--offline")) {
  console.log(`Collecting GitHub data for ${profile.handle}…`);
  const fresh = await collect(profile.handle, token);
  fresh.posts = await feedPosts(profile.blog?.feed);
  if (!fresh.posts.length && stats.posts?.length) fresh.posts = stats.posts; // keep last good feed
  stats = fresh;
  writeFileSync(STATS, JSON.stringify(stats, null, 1) + "\n");
} else {
  console.log("Offline (no GH_TOKEN or --offline): rendering from cached stats.json");
}

// Contributions from private work repositories (data/private-work.json), merged
// into the same calendar so the cards show one combined number.
const BB = ROOT + "data/private-work.json";
const extra = existsSync(BB) ? JSON.parse(readFileSync(BB, "utf8")) : null;
const d = derive(mergeExtra(stats, extra));
const L = profile.links ?? {};
const featured = profile.featured ?? [];
const products = profile.latestProjects ?? [];
const featuredNames = new Set(featured.map((f) => f.repo));
const shipped = d.recent.filter((r) => !featuredNames.has(r.name) && r.name !== profile.handle).slice(0, 3);
const posts = (stats.posts ?? []).slice(0, 4);
const socials = ["website", "linkedin", "github", "medium", "x", "tryhackme", "hackerrank", "email"].filter((k) => L[k]);
// Products: rows of three, with a final row of two at half width.
const productWidth = (i) => (products.length % 3 === 2 && i >= products.length - 2 ? 450 : 300);

const cards = {
  ...K.hero(profile),
  ...K.experience(profile),
  ...K.education(profile),
  ...K.clients(profile),
  ...K.now(profile),
  ...K.header("latest", "Latest projects", "hafiq.dev/projects"),
  ...Object.assign({}, ...products.map((f, i) => K.project(f, null, i, productWidth(i)))),
  ...K.stats(d),
  ...K.activity(d, stats.days ?? []),
  ...K.languages(d),
  ...K.history(d),
  ...K.oss(d),
  ...K.header("projects", "Open source", "packages & tools"),
  ...Object.assign({}, ...featured.map((f, i) => K.project(f, d.byName[f.repo], i + 2))),
  ...K.header("shipped", "Recently shipped", "latest pushes"),
  ...Object.assign({}, ...shipped.map((r, i) => K.repoCard(r, i))),
  ...K.header("writing", "Latest writing", profile.blog?.note ?? ""),
  ...Object.assign({}, ...posts.map((p, i) => K.post(p, i))),
  ...K.stack(profile),
  ...K.header("connect", "Connect", ""),
  ...Object.assign({}, ...socials.map((k) => K.social(k, L[k]))),
  ...K.footer(profile),
  ...K.cta("email", "Email me", C.lime, C.ink),
  ...K.cta("website", "hafiq.dev", C.orange, C.ink),
  ...K.cta("linkedin", "LinkedIn", "#0A66C2", C.white),
};

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
for (const [name, svg] of Object.entries(cards)) writeFileSync(DIST + name + ".svg", svg);
console.log(`Wrote ${Object.keys(cards).length} cards`);

function mergeExtra(base, x) {
  if (!x?.days) return base;
  const days = new Map((base.days ?? []).map(([dt, n]) => [dt, n]));
  for (const [dt, n] of Object.entries(x.days)) if (days.has(dt)) days.set(dt, days.get(dt) + n);
  const years = (base.years ?? []).map((y) => ({ ...y }));
  for (const [dt, n] of Object.entries(x.days)) {
    const y = years.find((v) => v.year === Number(dt.slice(0, 4)));
    if (y) y.total += n;
  }
  const last = years.at(-1);
  if (last) { last.commits += x.commits ?? 0; last.prs += x.prs ?? 0; }
  return { ...base, days: [...days.entries()], years };
}

// ── README ───────────────────────────────────────────────────────────────────
const img = (name, w, alt) => `<img src="${CARDS}/${name}.svg" width="${w}" alt="${esc(alt)}">`;
const pic = (name, w, alt) =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="${CARDS}/${name}-dark.svg">${img(`${name}-light`, w, alt)}</picture>`;
const a = (href, inner) => `<a href="${esc(href)}">${inner}</a>`;
const gh = `https://github.com/${profile.handle}`;
const site = profile.website ?? gh;
const slug = K.slugify;

const blocks = [
  a(site, img("hero", "100%", `${profile.name}, ${profile.headline}`)),
  a(L.linkedin ?? site, pic("experience", "50%", `Experience: ${profile.experience?.[0]?.role ?? ""}`)),
  a(L.linkedin ?? site, pic("education", "50%", "Education and certifications")),
  a(profile.clients?.url ?? site, img("clients", "100%", profile.clients?.headline ?? "Client work")),
  a(site, pic("now", "100%", "What I'm doing now")),
  products.length && a(`${site}/projects`, pic("h-latest", "100%", "Latest projects")),
  ...products.map((f, i) => a(f.url ?? site, pic(`project-${slug(f.title)}`, productWidth(i) === 450 ? "50%" : "33.33%", `${f.title}: ${f.blurb}`))),
  a(gh, img("stats", "50%", `${d.allTime ?? "—"} contributions all time`)),
  a(gh, img("activity", "50%", `${d.longest ?? 0}-day longest streak, ${d.personality}`)),
  a(`${gh}?tab=repositories`, img("languages", "100%", `Top language: ${d.languages[0]?.name ?? "—"}`)),
  a(gh, img("history", "50%", "Contributions per year")),
  a(`${gh}?tab=repositories&sort=stargazers`, img("oss", "50%", `${d.stars} stars across ${d.repoCount} public repos`)),
  a(`${gh}?tab=repositories&sort=stargazers`, pic("h-projects", "100%", "Open source")),
  ...featured.map((f) => a(d.byName[f.repo]?.homepage || `${gh}/${f.repo}`, pic(`project-${slug(f.repo)}`, "33.33%", `${f.title}: ${f.blurb}`))),
  shipped.length && a(`${gh}?tab=repositories&sort=updated`, pic("h-shipped", "100%", "Recently shipped")),
  ...shipped.map((r) => a(r.url, pic(`repo-${slug(r.name)}`, "33.33%", r.name))),
  posts.length && a(profile.blog?.url ?? site, pic("h-writing", "100%", "Latest writing")),
  ...posts.map((p) => a(p.url, pic(`post-${slug(p.title).slice(0, 44)}`, "50%", p.title))),
  pic("stack", "100%", `Tech stack: ${(profile.stack ?? []).map(([n]) => n).join(", ")}`),
  pic("h-connect", "100%", "Connect"),
  ...socials.map((k) => a(L[k], pic(`social-${k}`, "25%", k))),
].filter(Boolean);

const thm = L.tryhackme
  ? `\n<p align="center">${a(L.tryhackme, `<img src="assets/tryhackme.png" alt="TryHackMe badge">`)}</p>\n`
  : "";

const readme = `<!-- GENERATED by profile/src/index.mjs. Edit profile/data/profile.json, not README.md. -->

<div align="center">${blocks.join("")}</div>
${thm}
<div align="center">${[
  a(L.email ?? site, img("footer", "100%", "Let's build something together")),
  a(L.email ?? site, img("cta-email", "33.33%", "Email me")),
  a(site, img("cta-website", "33.33%", "hafiq.dev")),
  a(L.linkedin ?? site, img("cta-linkedin", "33.33%", "LinkedIn")),
].join("")}</div>
`;
writeFileSync(REPO + "README.md", readme);
console.log("Wrote README.md");
