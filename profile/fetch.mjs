import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const output = new URL('profile/data/github.json', root);
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set; skipping GitHub data fetch.');
  process.exit(0);
}

const query = `query Profile($login:String!) {
  user(login:$login) {
    contributionsCollection {
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } }
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionYears
    }
    repositories(first:100, ownerAffiliations:OWNER, privacy:PUBLIC, orderBy:{field:UPDATED_AT,direction:DESC}) {
      totalCount nodes { name stargazerCount primaryLanguage { name color } languages(first:20, orderBy:{field:SIZE,direction:DESC}) { edges { size node { name color } } } }
    }
    followers { totalCount }
    pullRequests(first:1, states:OPEN) { totalCount }
    issues(first:1, states:OPEN) { totalCount }
  }
}`;

const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-cards-generator' },
  body: JSON.stringify({ query, variables: { login: (await import('./config.json', { with: { type: 'json' } })).default.username } })
});
if (!response.ok) throw new Error(`GitHub GraphQL request failed: ${response.status} ${response.statusText}`);
const result = await response.json();
if (result.errors?.length) throw new Error(result.errors.map((e) => e.message).join('\n'));
const u = result.data.user;
const repos = u.repositories.nodes;
const languages = new Map();
for (const repo of repos) for (const { size, node } of repo.languages.edges) languages.set(node.name, (languages.get(node.name) ?? 0) + size);
const days = u.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
let longest = 0, streak = 0, longestEnd = null, current = 0;
for (const day of days) {
  if (day.contributionCount) { streak++; if (streak > longest) { longest = streak; longestEnd = day.date; } }
  else streak = 0;
}
for (const day of [...days].reverse()) { if (day.contributionCount) current++; else break; }
const data = {
  fetchedAt: new Date().toISOString(), contributions: { total: u.contributionsCollection.contributionCalendar.totalContributions, days, currentStreak: current, longestStreak: longest, longestEnd },
  commits: u.contributionsCollection.totalCommitContributions, pullRequests: u.contributionsCollection.totalPullRequestContributions,
  issues: u.contributionsCollection.totalIssueContributions, stars: repos.reduce((n, r) => n + r.stargazerCount, 0), repos: u.repositories.totalCount,
  followers: u.followers.totalCount,
  languages: [...languages].map(([name, bytes]) => ({ name, bytes })).sort((a,b) => b.bytes-a.bytes),
  repositories: repos.map((r) => ({ name: r.name, stars: r.stargazerCount, language: r.primaryLanguage?.name ?? null, color: r.primaryLanguage?.color ?? '#E1141A' }))
};
await mkdir(dirname(fileURLToPath(output)), { recursive: true });
await writeFile(output, `${JSON.stringify(data, null, 2)}\n`);
console.log('Saved public GitHub data to profile/data/github.json');
