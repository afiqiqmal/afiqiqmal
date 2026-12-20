// Entry point: collect stats, render every card, then rebuild README.md.
//   GH_TOKEN=... node src/index.mjs     refresh from GitHub, then render
//   node src/index.mjs                  render from the cached data/stats.json
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { collect, mediumPosts } from "./github.mjs";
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
  fresh.posts = await mediumPosts(profile.mediumFeed);
  if (!fresh.posts.length && stats.posts?.length) fresh.posts = stats.posts; // keep last good feed
  stats = fresh;
  writeFileSync(STATS, JSON.stringify(stats, null, 1) + "\n");
} else {
  console.log("Offline (no GH_TOKEN or --offline): rendering from cached stats.json");
}

const d = derive(stats);
const featured = profile.featured ?? [];
const featuredNames = new Set(featured.map((f) => f.repo));
const shipped = d.recent.filter((r) => !featuredNames.has(r.name) && r.name !== profile.handle).slice(0, 6);
const posts = (stats.posts ?? []).slice(0, 4);
const socials = ["github", "linkedin", "medium", "facebook"].filter((k) => profile.links?.[k]);

const cards = {
  ...K.hero(profile),
  ...K.stats(d),
  ...K.activity(d, stats.days ?? []),
  ...K.languages(d),
  ...K.history(d),
  ...K.oss(d),
  ...K.now(profile),
  ...K.header("projects", "Featured projects", "open source"),
  ...K.header("shipped", "Recently shipped", "latest pushes"),
  ...K.header("writing", "Latest writing", "on medium"),
  ...K.header("connect", "Connect", ""),
  ...Object.assign({}, ...featured.map((f, i) => K.project(f, d.byName[f.repo], i))),
  ...Object.assign({}, ...shipped.map((r, i) => K.repoCard(r, i))),
  ...Object.assign({}, ...posts.map((p, i) => K.post(p, i))),
  ...K.stack(profile),
  ...Object.assign({}, ...socials.map((k) => K.social(k, profile.links[k]))),
  ...K.footer(profile),
  ...K.cta("linkedin", "LinkedIn", C.ink, C.lime),
  ...K.cta("medium", "Medium", C.blue, C.paper),
  ...K.cta("github", "GitHub", C.pink, C.ink),
};

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
for (const [name, svg] of Object.entries(cards)) writeFileSync(DIST + name + ".svg", svg);
console.log(`Wrote ${Object.keys(cards).length} cards`);

// ── README ───────────────────────────────────────────────────────────────────
const img = (name, w, alt) => `<img src="${CARDS}/${name}.svg" width="${w}" alt="${esc(alt)}">`;
const pic = (name, w, alt) =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="${CARDS}/${name}-dark.svg">${img(`${name}-light`, w, alt)}</picture>`;
const a = (href, inner) => `<a href="${esc(href)}">${inner}</a>`;
const gh = `https://github.com/${profile.handle}`;
const L = profile.links;

const blocks = [
  a(L.github ?? gh, img("hero", "100%", `${profile.name}, ${profile.headline}`)),
  a(gh, img("stats", "50%", `GitHub stats: ${d.allTime ?? "—"} contributions all time`)),
  a(gh, img("activity", "50%", `${d.longest ?? 0}-day longest streak, ${d.personality}`)),
  a(`${gh}?tab=repositories`, img("languages", "100%", `Top language: ${d.languages[0]?.name ?? "—"}`)),
  a(gh, img("history", "50%", "Contributions per year")),
  a(`${gh}?tab=repositories&sort=stargazers`, img("oss", "50%", `${d.stars} stars across ${d.repoCount} public repos`)),
  pic("now", "100%", "What I'm doing now"),
  pic("h-projects", "100%", "Featured projects"),
  ...featured.map((f) => a(d.byName[f.repo]?.homepage || `${gh}/${f.repo}`, pic(`project-${K.slugify(f.repo)}`, "33.33%", `${f.title}: ${f.blurb}`))),
  shipped.length && a(`${gh}?tab=repositories&sort=updated`, pic("h-shipped", "100%", "Recently shipped")),
  ...shipped.map((r) => a(r.url, pic(`repo-${K.slugify(r.name)}`, "33.33%", r.name))),
  posts.length && a(L.medium, pic("h-writing", "100%", "Latest writing")),
  ...posts.map((p) => a(p.url, pic(`post-${K.slugify(p.title).slice(0, 44)}`, "50%", p.title))),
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
<details>
<summary><b>More GitHub stats</b></summary>
<br>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github-readme-activity-graph.vercel.app/graph?username=${profile.handle}&bg_color=0D1117&color=E6EDF3&line=CDF564&point=CDF564&area=true&hide_border=true">
  <img src="https://github-readme-activity-graph.vercel.app/graph?username=${profile.handle}&bg_color=FFFFFF&color=18181B&line=4100F5&point=4100F5&area=true&hide_border=true" alt="Contribution activity graph" width="100%">
</picture>
</details>

<div align="center">${[
  a(L.linkedin ?? gh, img("footer", "100%", "Let's build something together")),
  a(L.linkedin ?? gh, img("cta-linkedin", "33.33%", "LinkedIn")),
  a(L.medium ?? gh, img("cta-medium", "33.33%", "Medium")),
  a(gh, img("cta-github", "33.33%", "GitHub")),
].join("")}</div>
`;
writeFileSync(REPO + "README.md", readme);
console.log("Wrote README.md");
