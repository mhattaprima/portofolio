import { SITE_CONFIG } from '../config/site.js';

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
};

const cacheKey = (username) => `gh_portfolio_cache_v2_${username.toLowerCase()}`;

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
    label: item?.label || labelMap[provider] || provider.charAt(0).toUpperCase() + provider.slice(1),
    url,
    handle: item?.handle || (cleanPath ? `@${cleanPath.replace(/^@/, '').replace(/^(in|channel)\//i, '')}` : url),
  };
}

export function compactNumber(value) {
  return new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value) || 0);
}

export function formatRelativeDate(isoString) {
  if (!isoString) return '';
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return '';
  const diffDays = Math.floor((Date.now() - ts) / 86400000);
  if (diffDays <= 0) return 'today';
  if (diffDays === 1) return '1d ago';
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  const diffYears = Math.floor(diffMonths / 12);
  return `${diffYears}y ago`;
}

export function getActiveUsername() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('username') || SITE_CONFIG.username || 'mhattaprima';
  return raw.replace(/^@/, '').trim() || 'mhattaprima';
}

function readCache(username) {
  try {
    const raw = localStorage.getItem(cacheKey(username));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const maxAgeMs = (SITE_CONFIG.cacheTtlMinutes || 15) * 60 * 1000;
    if (!parsed?.data || Date.now() - (parsed.savedAt || 0) > maxAgeMs) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(username, data) {
  try {
    localStorage.setItem(cacheKey(username), JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // Ignore storage quota errors
  }
}

function computeLanguageShares(repos) {
  const counts = new Map();
  const nonForks = repos.filter((r) => !r.fork && r.language);
  const pool = nonForks.length ? nonForks : repos.filter((r) => r.language);
  for (const repo of pool) {
    counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  if (!total) return [];
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({
      name,
      color: LANGUAGE_COLORS[name] || '#8b8d83',
      percentage: Math.max(1, Math.round((count / total) * 100)),
    }));
}

function normalizeSnapshot(raw, requestedUsername) {
  if (!raw?.profile) return null;
  if (raw.username?.toLowerCase() !== requestedUsername.toLowerCase()) return null;
  return {
    username: raw.profile.username || raw.username,
    syncedAt: raw.syncedAt || null,
    source: raw.source || 'snapshot',
    profile: raw.profile,
    socialAccounts: (raw.socialAccounts || []).map(normalizeSocialAccount).filter(Boolean),
    languages: raw.languages || [],
    repos: (raw.repos || []).map((r) => ({
      ...r,
      description: r.description || SITE_CONFIG.repoNotes[r.name] || '',
    })),
    contributions: raw.contributions || {
      totalContributions: 0,
      streak: { current: 0, longest: 0, totalDays: 0 },
      days: [],
    },
  };
}

async function fetchSnapshot(username) {
  try {
    const res = await fetch('./data/github-profile.json', { cache: 'no-cache' });
    if (!res.ok) return null;
    const raw = await res.json();
    return normalizeSnapshot(raw, username);
  } catch {
    return null;
  }
}

async function fetchLiveGitHub(username, snapshot) {
  const [userRes, reposRes, socialsRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: { Accept: 'application/vnd.github+json' },
    }),
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`, {
      headers: { Accept: 'application/vnd.github+json' },
    }),
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}/social_accounts`, {
      headers: { Accept: 'application/vnd.github+json' },
    }).catch(() => null),
  ]);

  if (userRes.status === 404) {
    const err = new Error(`GitHub user @${username} was not found.`);
    err.code = 'NOT_FOUND';
    throw err;
  }

  if (!userRes.ok || !reposRes.ok) {
    const err = new Error(`GitHub API returned ${userRes.status}/${reposRes.status}.`);
    err.code = userRes.status === 403 || reposRes.status === 403 ? 'RATE_LIMITED' : 'API_ERROR';
    throw err;
  }

  const [userData, repoList] = await Promise.all([userRes.json(), reposRes.json()]);
  let socialAccounts = snapshot?.socialAccounts || [];
  if (socialsRes?.ok) {
    const rawSocials = await socialsRes.json().catch(() => null);
    if (Array.isArray(rawSocials)) {
      socialAccounts = rawSocials.map(normalizeSocialAccount).filter(Boolean);
    }
  }
  const pinnedSet = new Set(snapshot?.repos?.filter((r) => r.pinned).map((r) => r.name) || []);

  const repos = repoList
    .filter((r) => !r.archived)
    .map((r) => ({
      name: r.name,
      description: r.description || SITE_CONFIG.repoNotes[r.name] || '',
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
      pinned: pinnedSet.has(r.name),
    }));

  // Keep byte-weighted languages from snapshot if repo count matches, else compute live
  const sameRepoSet =
    snapshot &&
    snapshot.languages?.length > 0 &&
    snapshot.repos?.length === repos.length &&
    snapshot.repos.every((sr) => repos.some((r) => r.name === sr.name));

  const languages = sameRepoSet ? snapshot.languages : computeLanguageShares(repos);
  const totalStars = repos.reduce((sum, r) => sum + r.stars, 0);

  return {
    username: userData.login,
    syncedAt: new Date().toISOString(),
    source: 'live',
    profile: {
      username: userData.login,
      name: userData.name || userData.login,
      avatarUrl: userData.avatar_url || '',
      bio: userData.bio || '',
      location: userData.location || '',
      company: userData.company || '',
      websiteUrl: userData.blog || '',
      email: userData.email || snapshot?.profile?.email || '',
      twitterUsername: userData.twitter_username || '',
      followers: userData.followers || 0,
      following: userData.following || 0,
      totalRepos: userData.public_repos ?? repos.length,
      totalStars,
      htmlUrl: userData.html_url || `https://github.com/${username}`,
      createdAt: userData.created_at || '',
    },
    socialAccounts,
    languages,
    repos,
    contributions: snapshot?.contributions || {
      totalContributions: 0,
      streak: { current: 0, longest: 0, totalDays: 0 },
      days: [],
    },
  };
}

export async function loadGitHubPortfolio(username, { force = false } = {}) {
  const snapshot = await fetchSnapshot(username);

  if (!force) {
    const cached = readCache(username);
    if (cached) {
      return { data: cached, status: 'cached', warning: null };
    }
  }

  try {
    const live = await fetchLiveGitHub(username, snapshot);
    writeCache(username, live);
    return { data: live, status: 'live', warning: null };
  } catch (err) {
    if (snapshot) {
      const reason =
        err.code === 'RATE_LIMITED'
          ? 'GitHub API rate limit reached — showing synced snapshot.'
          : 'Live GitHub unreachable — showing synced snapshot.';
      return { data: snapshot, status: 'snapshot', warning: reason };
    }
    throw err;
  }
}

export async function fetchRepoReadme(username, repoName, branch = 'main') {
  const candidates = [branch, branch === 'main' ? 'master' : 'main'].filter(Boolean);
  const files = ['README.md', 'readme.md', 'Readme.md'];
  for (const br of candidates) {
    for (const file of files) {
      try {
        const res = await fetch(
          `https://raw.githubusercontent.com/${encodeURIComponent(username)}/${encodeURIComponent(repoName)}/${encodeURIComponent(br)}/${file}`,
        );
        if (res.ok) {
          const text = await res.text();
          return { markdown: text, branch: br };
        }
      } catch {
        // Continue trying next candidate
      }
    }
  }
  return { markdown: null, branch: candidates[0] || 'main' };
}
