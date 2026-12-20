import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_FILE = resolve(__dirname, '../public/data/github-profile.json');

const argUserIndex = process.argv.indexOf('--username');
const username = (
  (argUserIndex > -1 ? process.argv[argUserIndex + 1] : '') ||
  process.env.GITHUB_USERNAME ||
  'mhattaprima'
)
  .replace(/^@/, '')
  .trim();
const token = process.env.GITHUB_TOKEN || '';

const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Dart: '#00B4AB',
  HTML: '#e34c26',
  CSS: '#663399',
  PLpgSQL: '#336790',
  Python: '#3572A5',
  Vue: '#41b883',
  PHP: '#4F5D95',
  Java: '#b07219',
  Kotlin: '#A97BFF',
  Go: '#00ADD8',
  Rust: '#dea584',
  Shell: '#89e051',
  C: '#555555',
  'C++': '#f34b7d',
};

const baseHeaders = {
  'User-Agent': 'mhattaprima-portfolio-sync',
};

const apiHeaders = {
  ...baseHeaders,
  Accept: 'application/vnd.github+json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

async function readExistingSnapshot() {
  try {
    const raw = await readFile(OUT_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed?.username?.toLowerCase() === username.toLowerCase() ? parsed : null;
  } catch {
    return null;
  }
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, { ...options, headers: { ...apiHeaders, ...(options.headers || {}) } });
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText} (${url})`);
  }
  return res.json();
}

function parseContributionsHtml(html) {
  const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in the last year/i);
  const totalContributions = totalMatch ? Number(totalMatch[1].replace(/,/g, '')) : 0;

  // Match tool-tip counts paired with contribution td cells
  const tipCounts = new Map();
  const tipRegex = /for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
  let m;
  while ((m = tipRegex.exec(html)) !== null) {
    const id = m[1];
    const text = m[2].trim();
    const numMatch = text.match(/^(\d+)\s+contribution/i);
    tipCounts.set(id, numMatch ? Number(numMatch[1]) : 0);
  }

  const days = [];
  const tdRegex = /<td[^>]*class="ContributionCalendar-day"[^>]*>/g;
  while ((m = tdRegex.exec(html)) !== null) {
    const tag = m[0];
    const date = tag.match(/data-date="([^"]+)"/)?.[1];
    const level = Number(tag.match(/data-level="([^"]+)"/)?.[1] || 0);
    const id = tag.match(/id="([^"]+)"/)?.[1];
    if (!date) continue;
    const count = id && tipCounts.has(id) ? tipCounts.get(id) : level > 0 ? level : 0;
    days.push({ date, level, count });
  }

  days.sort((a, b) => a.date.localeCompare(b.date));

  let longest = 0;
  let running = 0;
  let totalDays = 0;
  for (const d of days) {
    if (d.level > 0 || d.count > 0) {
      running += 1;
      totalDays += 1;
      if (running > longest) longest = running;
    } else {
      running = 0;
    }
  }

  let current = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].level > 0 || days[i].count > 0) {
      current += 1;
    } else if (i < days.length - 1) {
      break;
    }
  }

  return {
    totalContributions,
    streak: { current, longest, totalDays },
    days,
  };
}

async function fetchContributions() {
  if (token) {
    try {
      const query = `
        query($login: String!) {
          user(login: $login) {
            pinnedItems(first: 6, types: [REPOSITORY]) {
              nodes {
                ... on Repository {
                  name
                }
              }
            }
            contributionsCollection {
              contributionCalendar {
                totalContributions
                weeks {
                  contributionDays {
                    date
                    contributionCount
                    contributionLevel
                  }
                }
              }
            }
          }
        }
      `;
      const payload = await fetchJson('https://api.github.com/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { login: username } }),
      });
      const user = payload?.data?.user;
      const cal = user?.contributionsCollection?.contributionCalendar;
      if (cal) {
        const levelMap = {
          NONE: 0,
          FIRST_QUARTILE: 1,
          SECOND_QUARTILE: 2,
          THIRD_QUARTILE: 3,
          FOURTH_QUARTILE: 4,
        };
        const days = cal.weeks.flatMap((w) =>
          w.contributionDays.map((d) => ({
            date: d.date,
            count: d.contributionCount,
            level: levelMap[d.contributionLevel] ?? 0,
          })),
        );
        days.sort((a, b) => a.date.localeCompare(b.date));
        let longest = 0;
        let running = 0;
        let totalDays = 0;
        for (const d of days) {
          if (d.count > 0) {
            running += 1;
            totalDays += 1;
            if (running > longest) longest = running;
          } else {
            running = 0;
          }
        }
        let current = 0;
        for (let i = days.length - 1; i >= 0; i -= 1) {
          if (days[i].count > 0) current += 1;
          else if (i < days.length - 1) break;
        }
        const pinnedNames = (user?.pinnedItems?.nodes || []).map((n) => n?.name).filter(Boolean);
        return {
          totalContributions: cal.totalContributions,
          streak: { current, longest, totalDays },
          days,
          pinnedNames,
        };
      }
    } catch (err) {
      console.warn('[sync-github] GraphQL unavailable, falling back to public HTML:', err.message);
    }
  }

  const res = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
    headers: baseHeaders,
  });
  if (!res.ok) throw new Error(`Contributions HTML ${res.status}`);
  const html = await res.text();
  return { ...parseContributionsHtml(html), pinnedNames: [] };
}

async function fetchLanguagesFromRepos(repos) {
  const byteTotals = new Map();
  const sample = repos.filter((r) => !r.fork).slice(0, 20);
  await Promise.all(
    sample.map(async (repo) => {
      if (!repo.languages_url) return;
      try {
        const langObj = await fetchJson(repo.languages_url);
        for (const [lang, bytes] of Object.entries(langObj)) {
          byteTotals.set(lang, (byteTotals.get(lang) || 0) + Number(bytes || 0));
        }
      } catch {
        // Ignore individual repo language failures
      }
    }),
  );

  const totalBytes = [...byteTotals.values()].reduce((a, b) => a + b, 0);
  if (!totalBytes) {
    // Fallback to primary repo language count
    const counts = new Map();
    for (const r of sample) {
      if (!r.language) continue;
      counts.set(r.language, (counts.get(r.language) || 0) + 1);
    }
    const sum = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        color: LANGUAGE_COLORS[name] || '#8b8d83',
        percentage: Math.round((count / sum) * 100),
      }));
  }

  return [...byteTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, bytes]) => ({
      name,
      color: LANGUAGE_COLORS[name] || '#8b8d83',
      percentage: Math.max(1, Math.round((bytes / totalBytes) * 100)),
    }));
}

function normalizeSocialAccount(item) {
  const url = String(item?.url || '').trim();
  if (!/^https?:\/\//i.test(url)) return null;
  const providerRaw = String(item?.provider || 'generic').toLowerCase();
  const host = url.toLowerCase();
  let provider = providerRaw;
  if (provider === 'generic') {
    if (host.includes('instagram.com')) provider = 'instagram';
    else if (host.includes('linkedin.com')) provider = 'linkedin';
    else if (host.includes('twitter.com') || host.includes('x.com')) provider = 'twitter';
    else if (host.includes('youtube.com')) provider = 'youtube';
    else if (host.includes('tiktok.com')) provider = 'tiktok';
    else if (host.includes('facebook.com')) provider = 'facebook';
    else provider = 'website';
  }
  const cleanPath = url.replace(/^https?:\/\/(www\.)?[^/]+\/?/i, '').replace(/\/+$/, '');
  const labelMap = {
    instagram: 'Instagram',
    linkedin: 'LinkedIn',
    twitter: 'X',
    youtube: 'YouTube',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    website: 'Website',
  };
  return {
    provider,
    label: labelMap[provider] || provider.charAt(0).toUpperCase() + provider.slice(1),
    url,
    handle: cleanPath ? `@${cleanPath.replace(/^@/, '').replace(/^(in|channel)\//i, '')}` : url,
  };
}

async function fetchSocialAccounts() {
  try {
    const raw = await fetchJson(`https://api.github.com/users/${encodeURIComponent(username)}/social_accounts`);
    return Array.isArray(raw) ? raw.map(normalizeSocialAccount).filter(Boolean) : [];
  } catch {
    return null;
  }
}

async function run() {
  const existing = await readExistingSnapshot();
  const warnings = [];

  let contributions = existing?.contributions || { totalContributions: 0, streak: { current: 0, longest: 0, totalDays: 0 }, days: [] };
  let pinnedNames = existing?.pinnedNames || [];
  let socialAccounts = existing?.socialAccounts || [];
  try {
    const freshContrib = await fetchContributions();
    contributions = {
      totalContributions: freshContrib.totalContributions,
      streak: freshContrib.streak,
      days: freshContrib.days,
    };
    if (freshContrib.pinnedNames?.length) pinnedNames = freshContrib.pinnedNames;
  } catch (err) {
    warnings.push(`contributions: ${err.message}`);
  }

  const freshSocials = await fetchSocialAccounts();
  if (freshSocials) {
    socialAccounts = freshSocials;
  } else {
    warnings.push('social_accounts: unavailable');
  }

  let profile = existing?.profile || null;
  let repos = existing?.repos || [];
  let languages = existing?.languages || [];
  let source = existing ? 'snapshot-merged' : 'partial-html';

  try {
    const [userData, repoList] = await Promise.all([
      fetchJson(`https://api.github.com/users/${encodeURIComponent(username)}`),
      fetchJson(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`),
    ]);

    const normalizedRepos = repoList
      .filter((r) => !r.archived)
      .map((r) => ({
        name: r.name,
        description: r.description || '',
        language: r.language || '',
        stars: r.stargazers_count || 0,
        forks: r.forks_count || 0,
        url: r.html_url,
        homepage: r.homepage || '',
        topics: Array.isArray(r.topics) ? r.topics : [],
        defaultBranch: r.default_branch || 'main',
        pushedAt: r.pushed_at || r.updated_at || '',
        createdAt: r.created_at || '',
        fork: Boolean(r.fork),
        pinned: pinnedNames.includes(r.name),
      }));

    languages = await fetchLanguagesFromRepos(repoList);
    const totalStars = normalizedRepos.reduce((sum, r) => sum + r.stars, 0);

    profile = {
      username: userData.login,
      name: userData.name || userData.login,
      avatarUrl: userData.avatar_url || '',
      bio: userData.bio || '',
      location: userData.location || '',
      company: userData.company || '',
      websiteUrl: userData.blog || '',
      email: userData.email || existing?.profile?.email || '',
      twitterUsername: userData.twitter_username || '',
      followers: userData.followers || 0,
      following: userData.following || 0,
      totalRepos: userData.public_repos ?? normalizedRepos.length,
      totalStars,
      htmlUrl: userData.html_url || `https://github.com/${username}`,
      createdAt: userData.created_at || '',
    };
    repos = normalizedRepos;
    source = 'github-api';
  } catch (err) {
    warnings.push(`api: ${err.message}`);
  }

  const output = {
    username,
    syncedAt: new Date().toISOString(),
    source,
    warnings,
    profile,
    socialAccounts,
    languages,
    repos,
    pinnedNames,
    contributions,
  };

  await mkdir(dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(
    `[sync-github] Wrote ${OUT_FILE} (source=${source}, repos=${repos.length}, socials=${socialAccounts.length}, contributions=${contributions.totalContributions}, days=${contributions.days?.length || 0})`,
  );
  if (warnings.length) {
    console.warn(`[sync-github] Warnings: ${warnings.join(' | ')}`);
  }
}

run().catch((err) => {
  console.error('[sync-github] Failed:', err);
  process.exit(1);
});
