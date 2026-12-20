import './styles/main.css';
import { SITE_CONFIG } from './config/site.js';
import {
  getActiveUsername,
  loadGitHubPortfolio,
  compactNumber,
  formatRelativeDate,
} from './lib/github.js';
import { icons } from './lib/icons.js';
import { initHeroVideo, initScrollMotion } from './lib/motion.js';
import { createRepoDrawer } from './lib/drawer.js';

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
};

const app = document.getElementById('app');
const drawer = createRepoDrawer();

let clockTimer = null;
let currentState = {
  username: getActiveUsername(),
  data: null,
  status: 'loading',
  warning: null,
  searchQuery: '',
  selectedLang: 'ALL',
  showAllRepos: false,
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[ch]);
}

function rollingPill(label, { href = '', action = '', extraClass = '', targetBlank = true } = {}) {
  const inner = `
    <span class="c-link">
      <span class="c-link__inner">
        <span>${escapeHtml(label)}</span>
        <span class="c-link__animated" aria-hidden="true">${escapeHtml(label)}</span>
      </span>
    </span>
  `;
  if (href) {
    const attrs = targetBlank ? 'target="_blank" rel="noopener noreferrer"' : '';
    return `<a class="c-button ${extraClass}" href="${escapeHtml(href)}" ${attrs}>${inner}</a>`;
  }
  return `<button class="c-button ${extraClass}" type="button" ${action ? `data-action="${escapeHtml(action)}"` : ''}>${inner}</button>`;
}

function resolveTimezone(locationText) {
  const loc = String(locationText || '').toLowerCase();
  if (loc.includes('indonesia') || loc.includes('jakarta') || loc.includes('pasirian') || loc.includes('lumajang') || loc.includes('malang') || loc.includes('surabaya')) {
    return { tz: 'Asia/Jakarta', label: 'WIB' };
  }
  if (loc.includes('london') || loc.includes('uk') || loc.includes('manchester')) {
    return { tz: 'Europe/London', label: 'UK' };
  }
  return { tz: SITE_CONFIG.timeZone || 'Asia/Jakarta', label: SITE_CONFIG.timeZoneLabel || 'WIB' };
}

function startClock(locationText) {
  if (clockTimer) window.clearInterval(clockTimer);
  const { tz, label } = resolveTimezone(locationText);
  const update = () => {
    const hourEl = document.querySelector('[data-clock-hour]');
    const minEl = document.querySelector('[data-clock-minute]');
    const labelEl = document.querySelector('[data-clock-tz]');
    if (!hourEl || !minEl) return;
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: tz,
      }).formatToParts(new Date());
      hourEl.textContent = parts.find((p) => p.type === 'hour')?.value || '--';
      minEl.textContent = parts.find((p) => p.type === 'minute')?.value || '--';
      if (labelEl) labelEl.textContent = label;
    } catch {
      const now = new Date();
      hourEl.textContent = String(now.getHours()).padStart(2, '0');
      minEl.textContent = String(now.getMinutes()).padStart(2, '0');
    }
  };
  update();
  clockTimer = window.setInterval(update, 15000);
}

function getFilteredRepos(repos) {
  const q = currentState.searchQuery.trim().toLowerCase();
  const lang = currentState.selectedLang;
  return repos.filter((repo) => {
    if (lang !== 'ALL' && (repo.language || 'Other') !== lang) return false;
    if (!q) return true;
    const hay = `${repo.name} ${repo.description || ''} ${repo.language || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
    return hay.includes(q);
  });
}

function renderProjectsHtml(repos) {
  const filtered = getFilteredRepos(repos);
  const limit = currentState.showAllRepos ? filtered.length : SITE_CONFIG.featuredLimit || 7;
  const visible = filtered.slice(0, limit);

  if (!visible.length) {
    return `<span class="rule-line"></span><p class="projects__empty">No public repositories match that filter yet.</p>`;
  }

  const rows = visible
    .map((repo, idx) => {
      const displayTitle = (repo.name || `Project ${idx + 1}`).replaceAll('-', ' ').toUpperCase();
      const lang = repo.language || 'Open source';
      const langColor = LANGUAGE_COLORS[lang] || '#8b8d83';
      const pushed = formatRelativeDate(repo.pushedAt);
      const leftMeta = idx === 0
        ? `FEATURED PROJECTS (${filtered.length})`
        : repo.pinned
          ? 'PINNED PROJECT'
          : lang;
      const rightMetaParts = [lang, `${compactNumber(repo.stars)} stars`];
      if (pushed) rightMetaParts.push(pushed);
      const safeHomepage = /^https?:\/\//i.test(repo.homepage || '') ? repo.homepage : '';

      return `
        <span class="rule-line ${idx % 2 === 1 ? 'rule-line--right' : ''}"></span>
        <article class="project-row" data-reveal>
          <div class="project-row__meta tabular">
            <span>${escapeHtml(leftMeta)}</span>
            <span class="project-row__lang-wrap">
              <span class="lang-dot" style="background: ${escapeHtml(langColor)}"></span>
              ${escapeHtml(rightMetaParts.join(' / '))}
            </span>
          </div>
          <a
            class="project-row__title-link"
            href="${escapeHtml(repo.url)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <h2 class="project-row__title">
              <span class="project-row__title-base">${escapeHtml(displayTitle)}</span>
              <span class="project-row__title-accent" aria-hidden="true">${escapeHtml(displayTitle)}</span>
            </h2>
          </a>
          ${repo.description ? `<p class="project-row__desc">${escapeHtml(repo.description)}</p>` : ''}
          <div class="project-row__actions">
            <a class="project-action" href="${escapeHtml(repo.url)}" target="_blank" rel="noopener noreferrer">
              View project ${icons.arrowUpRight(14)}
            </a>
            <button class="project-action project-action--muted" type="button" data-inspect-repo="${escapeHtml(repo.name)}">
              ${icons.book(13)} Inspect README
            </button>
            ${
              safeHomepage
                ? `<a class="project-action project-action--muted" href="${escapeHtml(safeHomepage)}" target="_blank" rel="noopener noreferrer">
                    Live demo ${icons.globe(13)}
                  </a>`
                : ''
            }
          </div>
        </article>
      `;
    })
    .join('');

  const moreButton =
    filtered.length > limit
      ? `<div class="projects__more">
          <button class="kinetic-btn kinetic-btn--quiet" type="button" data-action="toggle-all-repos">
            Show all repositories (${filtered.length}) ${icons.arrowDown(14)}
          </button>
        </div>`
      : currentState.showAllRepos && filtered.length > (SITE_CONFIG.featuredLimit || 7)
        ? `<div class="projects__more">
            <button class="kinetic-btn kinetic-btn--quiet" type="button" data-action="toggle-all-repos">
              Show featured only
            </button>
          </div>`
        : '';

  return `${rows}<span class="rule-line rule-line--right"></span>${moreButton}`;
}

function renderHeatmap(contributions) {
  const days = contributions?.days || [];
  if (!days.length) return '';

  const cells = days
    .map((d) => {
      const count = Number(d.count || 0);
      const label = `${count} ${count === 1 ? 'contribution' : 'contributions'} on ${d.date}`;
      return `<button type="button" class="heatmap__cell" data-level="${escapeHtml(d.level || 0)}" data-date="${escapeHtml(d.date)}" data-count="${count}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"></button>`;
    })
    .join('');

  return `
    <div class="heatmap" data-reveal>
      <div class="heatmap__head">
        <span class="heatmap__label tabular">${compactNumber(contributions.totalContributions)} contributions in the last year</span>
        <span class="heatmap__readout tabular" data-heatmap-readout aria-live="polite">Hover a square to inspect</span>
      </div>
      <div class="heatmap__scroll">
        <div class="heatmap__grid" role="img" aria-label="GitHub contribution heatmap for the last 52 weeks">
          ${cells}
        </div>
      </div>
      <div class="heatmap__legend">
        <span>Less</span>
        <span class="heatmap__cell" data-level="0"></span>
        <span class="heatmap__cell" data-level="1"></span>
        <span class="heatmap__cell" data-level="2"></span>
        <span class="heatmap__cell" data-level="3"></span>
        <span class="heatmap__cell" data-level="4"></span>
        <span>More</span>
      </div>
    </div>
  `;
}

function updateDocumentMeta(profile, bio) {
  const name = profile.name || profile.username;
  document.title = `${name} — Developer`;
  document.querySelector('meta[name="title"]')?.setAttribute('content', `${name} — Developer`);
  document.querySelector('meta[name="description"]')?.setAttribute('content', bio);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', `${name} — Developer`);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', bio);
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', profile.htmlUrl);
  if (profile.avatarUrl) {
    document.querySelector('meta[property="og:image"]')?.setAttribute('content', profile.avatarUrl);
  }
}

function renderLoading() {
  app.innerHTML = `
    <main class="page">
      <div class="fatal-state">
        <p class="hero__role">Connecting to GitHub</p>
        <h1>@${escapeHtml(currentState.username)}</h1>
        <p>Loading live repositories, languages, and public activity.</p>
      </div>
    </main>
  `;
}

function renderError(message) {
  app.innerHTML = `
    <main class="page">
      <div class="fatal-state">
        <p class="hero__role">GitHub Sync Error</p>
        <h1>Could not load @${escapeHtml(currentState.username)}</h1>
        <p>${escapeHtml(message)}</p>
        <div class="hero__actions">
          <button class="kinetic-btn kinetic-btn--primary" type="button" data-action="sync-now">
            Retry connection ${icons.refresh(14)}
          </button>
          <a class="kinetic-btn kinetic-btn--quiet" href="https://github.com/${encodeURIComponent(currentState.username)}" target="_blank" rel="noopener noreferrer">
            Open GitHub ${icons.arrowUpRight(14)}
          </a>
        </div>
      </div>
    </main>
  `;
  app.querySelector('[data-action="sync-now"]')?.addEventListener('click', () => bootstrap({ force: true }));
}

function renderPortfolio() {
  const { data, status, warning } = currentState;
  const profile = data.profile;
  const username = profile.username || currentState.username;
  const isDefaultUser = username.toLowerCase() === SITE_CONFIG.username.toLowerCase();
  const displayName = profile.name || (isDefaultUser ? SITE_CONFIG.defaultName : username);
  const nameParts = displayName.trim().split(/\s+/);
  const wordmarkHtml = nameParts.map((part) => escapeHtml(part)).join('<br />');
  const bio = profile.bio || (isDefaultUser ? SITE_CONFIG.defaultBio : `@${username} builds useful software in public.`);
  const location = profile.location || (isDefaultUser ? SITE_CONFIG.defaultLocation : 'GitHub');
  const languages = (data.languages || []).slice(0, 6);
  const hiddenSet = new Set(
    (isDefaultUser ? SITE_CONFIG.hiddenRepos || [] : []).map((name) => name.toLowerCase()),
  );
  const repos = (data.repos || []).filter((repo) => !hiddenSet.has((repo.name || '').toLowerCase()));
  const githubUrl = profile.htmlUrl || `https://github.com/${encodeURIComponent(username)}`;
  const primaryLang = languages[0]?.name || 'Software';
  const roleLine = languages.length
    ? `Developer / ${languages.slice(0, 2).map((l) => l.name).join(' and ')}`
    : 'Developer and open source builder';
  const email = SITE_CONFIG.contactEmail || profile.email || '';
  const contactHref = email ? `mailto:${email}?subject=${encodeURIComponent("Let's work together!")}` : githubUrl;
  const copyValue = email || githubUrl;
  const copyDisplay = email || `@${username}`;
  const contributions = data.contributions || { totalContributions: 0, streak: { current: 0, longest: 0, totalDays: 0 }, days: [] };
  const socialAccounts = (data.socialAccounts || []).slice();
  if (profile.twitterUsername && !socialAccounts.some((s) => s.provider === 'twitter')) {
    socialAccounts.push({
      provider: 'twitter',
      label: 'X',
      url: `https://x.com/${encodeURIComponent(profile.twitterUsername)}`,
      handle: `@${profile.twitterUsername}`,
    });
  }
  if (profile.websiteUrl && /^https?:\/\//i.test(profile.websiteUrl) && !socialAccounts.some((s) => s.url === profile.websiteUrl)) {
    socialAccounts.push({
      provider: 'website',
      label: 'Website',
      url: profile.websiteUrl,
      handle: profile.websiteUrl.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''),
    });
  }

  const socialIcon = (provider) => {
    if (provider === 'instagram') return icons.instagram(15);
    if (provider === 'linkedin') return icons.linkedin(15);
    if (provider === 'mail') return icons.mail(15);
    if (provider === 'github') return icons.github(15);
    return icons.globe(15);
  };

  const contactSocialLinks = [
    ...(email
      ? [{ provider: 'mail', label: 'Email', handle: email, url: `mailto:${email}`, external: false }]
      : []),
    ...socialAccounts.map((s) => ({
      provider: s.provider,
      label: s.label,
      handle: s.handle,
      url: s.url,
      external: true,
    })),
    { provider: 'github', label: 'GitHub', handle: `@${username}`, url: githubUrl, external: true },
  ];

  const statusText = status === 'live' ? 'Live GitHub' : status === 'cached' ? 'Synced' : 'Snapshot';
  const syncAge = data.syncedAt ? `Last synced ${new Date(data.syncedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Sync from GitHub';

  const activityRows = [
    { label: `${compactNumber(profile.totalRepos)} public repositories` },
    { label: `${compactNumber(profile.totalStars)} stars earned` },
    { label: `${compactNumber(profile.followers)} followers` },
    { label: `${compactNumber(profile.following)} following` },
    ...(contributions.totalContributions > 0
      ? [
          { label: `${compactNumber(contributions.totalContributions)} contributions (1y)` },
          { label: `${contributions.streak?.totalDays || 0} active days · ${contributions.streak?.longest || 0}d best streak` },
        ]
      : []),
    ...repos.slice(0, 6).map((repo) => ({
      label: repo.name,
      value: `${compactNumber(repo.stars)} stars`,
      href: repo.url,
    })),
  ];

  const langBarHtml = languages.length
    ? `
      <div class="lang-bar" role="img" aria-label="Language breakdown">
        ${languages.map((l) => `<span class="lang-bar__seg" style="width: ${l.percentage}%; background: ${escapeHtml(l.color || '#8b8d83')}" title="${escapeHtml(l.name)}: ${l.percentage}%"></span>`).join('')}
      </div>
      <div class="lang-list tabular">
        ${languages
          .map(
            (l) => `<span class="lang-list__item"><span class="lang-dot" style="background: ${escapeHtml(l.color || '#8b8d83')}"></span>${escapeHtml(l.name)} <span class="lang-list__pct">${l.percentage}%</span></span>`,
          )
          .join('')}
      </div>
    `
    : `<p class="activity__copy">Public GitHub repositories</p>`;

  const uniqueLangs = [...new Set(repos.map((r) => r.language || 'Other'))];
  const showControls = repos.length > 4;

  const footerItems = [
    ...(email ? [{ label: 'EMAIL', href: `mailto:${email}`, blank: false }] : []),
    ...socialAccounts.map((s) => ({ label: s.label.toUpperCase(), href: s.url, blank: true })),
    { label: 'GITHUB', href: githubUrl, blank: true },
    { label: 'REPOSITORIES', href: `${githubUrl}?tab=repositories`, blank: true },
  ].slice(0, 4);

  const footerPills = footerItems
    .map((item) => rollingPill(item.label, { href: item.href, targetBlank: item.blank }))
    .join('');

  const marqueeText = 'LET’S TALK — LET’S COLLABORATE — SAY HELLO — BUILD SOMETHING TOGETHER?';
  const indexLabel = `01 / ${String(Math.max(repos.length, 1)).padStart(2, '0')}`;
  const createdYear = profile.createdAt ? new Date(profile.createdAt).getFullYear() : '';

  updateDocumentMeta(profile, bio);

  app.innerHTML = `
    <main class="page">
      <nav class="nav" aria-label="Primary navigation">
        <div class="nav__left">
          <div class="nav__name">${wordmarkHtml}</div>
          <div class="nav__folio">
            ${escapeHtml(primaryLang)} developer<br />
            @${escapeHtml(username)}
          </div>
        </div>
        <div class="nav__right">
          <button
            class="nav__status"
            type="button"
            data-action="sync-now"
            title="${escapeHtml(syncAge)} — click to refresh from GitHub"
          >
            <span class="nav__status-dot ${status === 'live' || status === 'cached' ? 'is-live' : ''}"></span>
            <span class="nav__status-text">${escapeHtml(statusText)}</span>
            ${icons.refresh(12)}
          </button>
          ${rollingPill('contact', { action: 'scroll-contact', extraClass: 'nav__contact' })}
        </div>
      </nav>

      <div class="sync-notice" ${warning ? '' : 'hidden'} role="status">
        <span>${escapeHtml(warning || '')}</span>
        <button class="sync-notice__retry" type="button" data-action="sync-now">Retry live sync</button>
      </div>

      <section class="hero" aria-label="Introduction" style="background-image: url('./media/hero-poster.jpg');">
        <video
          class="hero__video"
          data-hero-video
          data-mobile-poster-only="true"
          autoplay
          muted
          loop
          playsinline
          preload="metadata"
          poster="./media/hero-poster.jpg"
          aria-hidden="true"
        >
          <source data-src="./media/hero.mp4" type="video/mp4" />
        </video>
        <div class="hero__wash" aria-hidden="true"></div>
        <div class="hero__frame" aria-hidden="true"></div>
        <div class="hero__content">
          <div class="hero__eyebrow">
            <span class="hero__dot" aria-hidden="true"></span>
            <span>PROFILE / @${escapeHtml(username)}</span>
            <span class="hero__index tabular">${indexLabel}</span>
          </div>

          <div class="hero__copy">
            <p class="hero__role">${escapeHtml(roleLine)}</p>
            <h1 class="hero__name">
              <span class="hero__name-main">${escapeHtml(displayName)}</span>
              <em>in public.</em>
            </h1>
            <p class="hero__bio">${escapeHtml(bio)}</p>
            <div class="hero__actions">
              <a class="kinetic-btn kinetic-btn--primary" href="#selected-work">
                Explore selected work ${icons.arrowDownRight(15)}
              </a>
              <a class="kinetic-btn kinetic-btn--quiet" href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">
                GitHub profile ${icons.arrowUpRight(15)}
              </a>
            </div>
          </div>

          <div class="hero__footer">
            <span>Synced from GitHub public work</span>
            <a class="hero__scroll" href="#selected-work">
              ${icons.arrowDown(14)} Scroll to explore
            </a>
          </div>
        </div>
      </section>

      <section class="projects" id="selected-work" aria-label="Featured GitHub projects">
        <div class="projects__controls" ${showControls ? '' : 'hidden'}>
          <label class="projects__search">
            ${icons.search(14)}
            <span class="sr-only">Filter repositories</span>
            <input type="search" placeholder="Filter repositories..." value="${escapeHtml(currentState.searchQuery)}" data-repo-search />
          </label>
          <div class="projects__filter-group" role="group" aria-label="Filter by language">
            <button type="button" class="filter-pill" data-lang-filter="ALL" aria-pressed="${currentState.selectedLang === 'ALL'}">All</button>
            ${uniqueLangs
              .map(
                (lang) => `<button type="button" class="filter-pill" data-lang-filter="${escapeHtml(lang)}" aria-pressed="${currentState.selectedLang === lang}">${escapeHtml(lang)}</button>`,
              )
              .join('')}
          </div>
        </div>
        <div data-projects-list>
          ${renderProjectsHtml(repos)}
        </div>
      </section>

      <section class="statement" data-reveal>
        <h2 class="section-kicker">PUBLIC REPOSITORIES</h2>
        <p class="statement__desc">
          ${escapeHtml(displayName)} shares ${compactNumber(profile.totalRepos)} public ${profile.totalRepos === 1 ? 'repository' : 'repositories'} on GitHub.
          <a href="${escapeHtml(githubUrl)}?tab=repositories" target="_blank" rel="noopener noreferrer">EXPLORE ALL PROJECTS</a>
        </p>
      </section>

      <section class="activity" aria-label="GitHub activity and stack">
        <div>
          <h2 class="section-kicker" data-reveal>GITHUB X ACTIVITY</h2>
          <div class="activity__table tabular" data-reveal>
            ${activityRows
              .map((row) =>
                row.href
                  ? `<a class="activity__item activity__item-link" href="${escapeHtml(row.href)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(row.label)}</strong><span>${escapeHtml(row.value)}</span></a>`
                  : `<div class="activity__item"><span>${escapeHtml(row.label)}</span></div>`,
              )
              .join('')}
          </div>
          ${renderHeatmap(contributions)}
        </div>

        <div class="activity__right">
          <div data-reveal>
            <h2 class="section-kicker">STACK & LANGUAGES</h2>
            ${langBarHtml}
            <p class="activity__copy">
              <a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">See my GitHub ${icons.arrowUpRight(14)}</a>
            </p>
          </div>

          <div data-reveal>
            <h2 class="section-kicker">ICEBREAKERS</h2>
            <p class="activity__copy">
              ${escapeHtml(bio)}
              <button class="inline-action" type="button" data-action="scroll-contact">Get in touch</button> to collaborate on web, mobile, or IoT projects.
            </p>
            <div class="profile-chip">
              ${
                profile.avatarUrl
                  ? `<img class="profile-chip__avatar" src="${escapeHtml(profile.avatarUrl)}" alt="${escapeHtml(displayName)}" width="44" height="44" decoding="async" />`
                  : `<span class="profile-chip__fallback" aria-hidden="true">${escapeHtml(nameParts.slice(0, 2).map((p) => p[0] || '').join('').toUpperCase())}</span>`
              }
              <div>
                <div class="profile-chip__name">${icons.github(13)} @${escapeHtml(username)}</div>
                <div class="profile-chip__meta tabular">
                  ${escapeHtml(location)}${createdYear ? ` · GitHub since ${createdYear}` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="contact" id="contact" aria-label="Contact">
        <p class="contact__desc" data-reveal>
          Got a question, proposal or project or want to work together on something? Feel free to reach out.
        </p>
        <span class="rule-line"></span>
        <div class="marquee">
          <a
            class="marquee__wrap"
            href="${escapeHtml(contactHref)}"
            ${email ? '' : 'target="_blank" rel="noopener noreferrer"'}
          >
            <div class="marquee__inner">
              <span class="marquee__span">
                ${marqueeText}
                <span class="marquee__span-accent" aria-hidden="true">${marqueeText}</span>
              </span>
              <span class="marquee__span" aria-hidden="true">
                ${marqueeText}
                <span class="marquee__span-accent">${marqueeText}</span>
              </span>
            </div>
          </a>
        </div>
        <span class="rule-line rule-line--right"></span>

        <div class="contact__copy-block">
          <button
            class="contact__handle"
            type="button"
            data-copy-value="${escapeHtml(copyValue)}"
          >
            ${escapeHtml(copyDisplay)}
          </button>
          <span class="contact__copy-pill" data-copy-pill aria-live="polite">
            ${icons.copy(12)} <span data-copy-label>Click to copy</span>
          </span>
          <div class="contact__socials" aria-label="Connected social media links">
            ${contactSocialLinks
              .map(
                (item) => `
                <a
                  class="contact__social-link"
                  href="${escapeHtml(item.url)}"
                  ${item.external ? 'target="_blank" rel="noopener noreferrer"' : ''}
                >
                  ${socialIcon(item.provider)}
                  <span class="contact__social-label">${escapeHtml(item.label)}</span>
                  <span class="contact__social-handle">${escapeHtml(item.handle)}</span>
                  ${item.external ? icons.arrowUpRight(13) : ''}
                </a>`,
              )
              .join('')}
          </div>
        </div>
      </section>

      <footer class="footer" id="js-footer">
        <div class="footer__left">
          <span class="footer__place">${escapeHtml(location.toUpperCase())}</span>
          <span class="footer__time tabular">
            <span data-clock-hour>--</span><span class="flash">:</span><span data-clock-minute>--</span>
            <span data-clock-tz style="margin-left: 0.35rem; color: var(--faint);">${escapeHtml(SITE_CONFIG.timeZoneLabel)}</span>
          </span>
        </div>

        <div class="footer__links">
          ${footerPills}
        </div>

        <div class="footer__credits">
          <span>
            Adapted from <a href="${SITE_CONFIG.credits.adaptedFromUrl}" target="_blank" rel="noopener noreferrer">${SITE_CONFIG.credits.adaptedFromName}</a> · MIT
          </span>
          <span>
            Design by <a href="${SITE_CONFIG.credits.designByUrl}" target="_blank" rel="noopener noreferrer">${SITE_CONFIG.credits.designByName}</a>
          </span>
        </div>
      </footer>
    </main>
  `;

  bindEvents(repos, username);
  startClock(location);
  initHeroVideo(app);
  initScrollMotion(app);
}

function bindEvents(repos, username) {
  app.querySelectorAll('[data-action="scroll-contact"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  app.querySelectorAll('[data-action="sync-now"]').forEach((btn) => {
    btn.addEventListener('click', () => bootstrap({ force: true }));
  });

  const copyBtn = app.querySelector('[data-copy-value]');
  const copyPill = app.querySelector('[data-copy-pill]');
  const copyLabel = app.querySelector('[data-copy-label]');
  copyBtn?.addEventListener('click', async () => {
    const value = copyBtn.getAttribute('data-copy-value') || '';
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (copyPill && copyLabel) {
      copyPill.classList.add('is-copied');
      copyLabel.textContent = 'Copied';
      window.setTimeout(() => {
        copyPill.classList.remove('is-copied');
        copyLabel.textContent = 'Click to copy';
      }, 2200);
    }
  });

  const projectsList = app.querySelector('[data-projects-list]');
  const bindRepoActions = () => {
    projectsList?.querySelectorAll('[data-inspect-repo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.getAttribute('data-inspect-repo');
        const repo = repos.find((r) => r.name === name);
        if (repo) drawer.open(username, repo, btn);
      });
    });

    projectsList?.querySelector('[data-action="toggle-all-repos"]')?.addEventListener('click', () => {
      currentState.showAllRepos = !currentState.showAllRepos;
      if (projectsList) {
        projectsList.innerHTML = renderProjectsHtml(repos);
        bindRepoActions();
      }
    });
  };
  bindRepoActions();

  const searchInput = app.querySelector('[data-repo-search]');
  searchInput?.addEventListener('input', (event) => {
    currentState.searchQuery = event.target.value || '';
    if (projectsList) {
      projectsList.innerHTML = renderProjectsHtml(repos);
      bindRepoActions();
    }
  });

  app.querySelectorAll('[data-lang-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentState.selectedLang = btn.getAttribute('data-lang-filter') || 'ALL';
      app.querySelectorAll('[data-lang-filter]').forEach((p) => {
        p.setAttribute('aria-pressed', String(p === btn));
      });
      if (projectsList) {
        projectsList.innerHTML = renderProjectsHtml(repos);
        bindRepoActions();
      }
    });
  });

  const readout = app.querySelector('[data-heatmap-readout]');
  app.querySelectorAll('.heatmap__cell[data-date]').forEach((cell) => {
    const show = () => {
      if (!readout) return;
      const count = Number(cell.getAttribute('data-count') || 0);
      const date = cell.getAttribute('data-date') || '';
      readout.textContent = `${count} ${count === 1 ? 'contribution' : 'contributions'} on ${date}`;
    };
    cell.addEventListener('mouseenter', show);
    cell.addEventListener('focus', show);
  });

  // Scroll contribution calendar to most recent week on narrow viewports
  const heatmapScroll = app.querySelector('.heatmap__scroll');
  if (heatmapScroll && heatmapScroll.scrollWidth > heatmapScroll.clientWidth) {
    heatmapScroll.scrollLeft = heatmapScroll.scrollWidth;
  }

  // Fallback monogram if avatar image fails to load offline
  const avatarImg = app.querySelector('.profile-chip__avatar');
  avatarImg?.addEventListener(
    'error',
    () => {
      const initials = (currentState.data?.profile?.name || username)
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0] || '')
        .join('')
        .toUpperCase();
      const span = document.createElement('span');
      span.className = 'profile-chip__fallback';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = initials || 'GH';
      avatarImg.replaceWith(span);
    },
    { once: true },
  );
}

async function bootstrap({ force = false } = {}) {
  const navStatus = app.querySelector('.nav__status');
  if (navStatus) navStatus.classList.add('is-syncing');
  if (!currentState.data) renderLoading();

  try {
    const result = await loadGitHubPortfolio(currentState.username, { force });
    currentState = {
      ...currentState,
      data: result.data,
      status: result.status,
      warning: result.warning,
    };
    renderPortfolio();
  } catch (err) {
    renderError(err?.message || 'Unable to reach GitHub right now.');
  }
}

bootstrap();
