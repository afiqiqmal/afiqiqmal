// Collects public profile data from the GitHub GraphQL API.
// Needs GH_TOKEN (github.token in Actions works; a PAT in PROFILE_TOKEN also
// counts private contributions).

const API = "https://api.github.com/graphql";

async function gql(token, query, variables) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API, {
      method: "POST",
      headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-cards" },
      body: JSON.stringify({ query, variables }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && !body.errors) return body.data;
    if (attempt >= 3) throw new Error(`GraphQL ${res.status}: ${JSON.stringify(body.errors ?? body).slice(0, 400)}`);
    await new Promise((r) => setTimeout(r, 1500 * attempt));
  }
}

const USER = `query($login:String!){user(login:$login){
  login name createdAt followers{totalCount}
  repositories(ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC,first:100,orderBy:{field:PUSHED_AT,direction:DESC}){
    totalCount
    nodes{name description url homepageUrl stargazerCount forkCount pushedAt isArchived
      primaryLanguage{name color}
      languages(first:8,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}
  pullRequests(states:MERGED){totalCount}
}}`;

const YEAR = `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){
  contributionsCollection(from:$from,to:$to){
    totalCommitContributions totalPullRequestContributions totalPullRequestReviewContributions
    totalIssueContributions restrictedContributionsCount
    contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;

export async function collect(login, token) {
  const { user } = await gql(token, USER, { login });
  if (!user) throw new Error(`User ${login} not found`);

  const now = new Date();
  const firstYear = new Date(user.createdAt).getUTCFullYear();
  const years = [];
  for (let y = firstYear; y <= now.getUTCFullYear(); y++) {
    const from = new Date(Date.UTC(y, 0, 1)).toISOString();
    const to = (y === now.getUTCFullYear() ? now : new Date(Date.UTC(y, 11, 31, 23, 59, 59))).toISOString();
    const c = (await gql(token, YEAR, { login, from, to })).user.contributionsCollection;
    years.push({
      year: y,
      total: c.contributionCalendar.totalContributions,
      commits: c.totalCommitContributions + c.restrictedContributionsCount,
      prs: c.totalPullRequestContributions,
      reviews: c.totalPullRequestReviewContributions,
      issues: c.totalIssueContributions,
    });
  }

  // Rolling last-12-months calendar for streaks and weekday patterns.
  const yearAgo = new Date(now); yearAgo.setUTCFullYear(now.getUTCFullYear() - 1);
  const last = (await gql(token, YEAR, { login, from: yearAgo.toISOString(), to: now.toISOString() })).user.contributionsCollection;
  const days = last.contributionCalendar.weeks.flatMap((w) => w.contributionDays).map((d) => [d.date, d.contributionCount]);

  const repos = user.repositories.nodes.map((n) => ({
    name: n.name, description: n.description, url: n.url, homepage: n.homepageUrl || null,
    stars: n.stargazerCount, forks: n.forkCount, pushedAt: n.pushedAt, archived: n.isArchived,
    language: n.primaryLanguage?.name ?? null, color: n.primaryLanguage?.color ?? null,
    languages: n.languages.edges.map((e) => [e.node.name, e.size, e.node.color]),
  }));

  return {
    source: "github",
    generatedAt: now.toISOString(),
    login: user.login,
    createdAt: user.createdAt,
    followers: user.followers.totalCount,
    mergedPRs: user.pullRequests.totalCount,
    repoCount: user.repositories.totalCount,
    years,
    days,
    repos,
  };
}

const decode = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

/** Latest posts from an RSS feed; best effort, never throws. */
export async function feedPosts(feed, limit = 4) {
  if (!feed) return [];
  try {
    const res = await fetch(feed, { headers: { "User-Agent": "profile-cards" } });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, limit);
    const pick = (s, tag) => {
      const m = s.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`));
      return m ? m[1].trim() : "";
    };
    return items.map(([, s]) => ({
      title: decode(pick(s, "title")),
      url: pick(s, "link").split("?")[0],
      date: new Date(pick(s, "pubDate")).toISOString().slice(0, 10),
      tags: [...s.matchAll(/<category>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/category>/g)].map((m) => decode(m[1])).slice(0, 3),
    })).filter((p) => p.title && p.url);
  } catch {
    return [];
  }
}
