// Turns raw stats.json into the numbers the cards print.
import { LANG_COLORS } from "./theme.mjs";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = "JFMAMJJASOND";

export function derive(stats) {
  const years = stats.years ?? [];
  const sum = (k) => (years.length ? years.reduce((a, y) => a + (y[k] ?? 0), 0) : null);
  const days = stats.days ?? [];
  const hasCalendar = days.length > 0;

  // Monthly totals for the last 12 calendar months.
  const now = stats.generatedAt ? new Date(stats.generatedAt) : new Date();
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    months.push({ key, label: MONTHS[d.getUTCMonth()], total: days.filter(([date]) => date.startsWith(key)).reduce((a, [, c]) => a + c, 0) });
  }

  // Streaks, active share and weekday rhythm.
  let longest = 0, run = 0, active = 0;
  const weekday = Array(7).fill(0);
  for (const [date, count] of days) {
    if (count > 0) { run++; active++; longest = Math.max(longest, run); } else run = 0;
    weekday[new Date(date + "T00:00:00Z").getUTCDay()] += count;
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i][1] > 0) current++;
    else if (i === days.length - 1) continue; // today may still be empty
    else break;
  }
  const last12 = days.reduce((a, [, c]) => a + c, 0);
  const activePct = days.length ? Math.round((active / days.length) * 100) : null;
  const weekendShare = last12 ? (weekday[0] + weekday[6]) / last12 : 0;
  const peak = weekday.indexOf(Math.max(...weekday));
  const personality = !hasCalendar ? "Building Quietly"
    : weekendShare > 0.38 ? "Weekend Warrior"
    : activePct >= 70 ? "Always Shipping"
    : activePct >= 40 ? "Steady Builder"
    : longest >= 7 ? "Sprint Mode"
    : "Deep Diver";

  // Languages by bytes across own non-archived repos.
  const repos = stats.repos ?? [];
  const langBytes = new Map();
  for (const r of repos) {
    if (r.archived) continue;
    const entries = r.languages?.length ? r.languages : r.language ? [[r.language, 1, r.color]] : [];
    for (const [name, size, color] of entries) {
      const prev = langBytes.get(name) ?? { name, size: 0, color: color || LANG_COLORS[name] || "#999" };
      prev.size += size;
      langBytes.set(name, prev);
    }
  }
  const totalBytes = [...langBytes.values()].reduce((a, l) => a + l.size, 0) || 1;
  let languages = [...langBytes.values()].sort((a, b) => b.size - a.size).map((l) => ({ ...l, pct: (l.size / totalBytes) * 100 }));
  if (languages.length > 6) {
    const rest = languages.slice(6).reduce((a, l) => a + l.pct, 0);
    languages = [...languages.slice(0, 6), { name: "Other", pct: rest, color: "#8B8B94" }];
  }

  const stars = repos.reduce((a, r) => a + (r.stars ?? 0), 0);
  const forks = repos.reduce((a, r) => a + (r.forks ?? 0), 0);
  const recent = [...repos].filter((r) => !r.archived).sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));

  return {
    since: stats.createdAt ? new Date(stats.createdAt).getUTCFullYear() : null,
    allTime: sum("total"),
    commits: sum("commits"),
    prs: sum("prs"),
    reviews: sum("reviews"),
    issues: sum("issues"),
    last12: hasCalendar ? last12 : null,
    months,
    longest: hasCalendar ? longest : null,
    current: hasCalendar ? current : null,
    activeDays: hasCalendar ? active : null,
    totalDays: days.length,
    activePct,
    weekday: WEEKDAYS.map((d, i) => ({ label: d, total: weekday[i], peak: hasCalendar && i === peak })),
    personality,
    years: years.map((y) => ({ year: y.year, total: y.total })),
    languages,
    stars,
    forks,
    followers: stats.followers ?? null,
    mergedPRs: stats.mergedPRs ?? null,
    repoCount: stats.repoCount ?? repos.length,
    recent,
    byName: Object.fromEntries(repos.map((r) => [r.name, r])),
  };
}
