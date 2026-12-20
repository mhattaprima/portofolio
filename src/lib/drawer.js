import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { fetchRepoReadme, compactNumber, formatRelativeDate } from './github.js';
import { icons } from './icons.js';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[ch]);
}

function rewriteRelativeUrls(container, username, repoName, branch) {
  const rawBase = `https://raw.githubusercontent.com/${encodeURIComponent(username)}/${encodeURIComponent(repoName)}/${encodeURIComponent(branch)}/`;
  const blobBase = `https://github.com/${encodeURIComponent(username)}/${encodeURIComponent(repoName)}/blob/${encodeURIComponent(branch)}/`;

  container.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src') || '';
    if (!/^https?:|^data:/i.test(src)) {
      img.setAttribute('src', `${rawBase}${src.replace(/^\.?\//, '')}`);
    }
    img.setAttribute('loading', 'lazy');
  });

  container.querySelectorAll('a[href]').forEach((anchor) => {
    const href = anchor.getAttribute('href') || '';
    if (href.startsWith('#')) return;
    if (!/^https?:|^mailto:/i.test(href)) {
      anchor.setAttribute('href', `${blobBase}${href.replace(/^\.?\//, '')}`);
    }
    anchor.setAttribute('target', '_blank');
    anchor.setAttribute('rel', 'noopener noreferrer');
  });
}

export function createRepoDrawer() {
  const backdrop = document.createElement('div');
  backdrop.className = 'drawer-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');

  const drawer = document.createElement('aside');
  drawer.className = 'drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-labelledby', 'drawer-repo-title');
  drawer.hidden = true;

  document.body.append(backdrop, drawer);

  let lastTrigger = null;
  let requestToken = 0;

  const close = () => {
    requestToken += 1;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    window.setTimeout(() => {
      if (!drawer.classList.contains('is-open')) drawer.hidden = true;
    }, 360);
    lastTrigger?.focus?.();
    lastTrigger = null;
  };

  backdrop.addEventListener('click', close);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drawer.classList.contains('is-open')) {
      close();
    }
  });

  const open = async (username, repo, triggerEl = null) => {
    lastTrigger = triggerEl;
    const token = (requestToken += 1);
    const displayName = (repo.name || 'Repository').replaceAll('-', ' ');
    const pushed = formatRelativeDate(repo.pushedAt);
    const safeHomepage = /^https?:\/\//i.test(repo.homepage || '') ? repo.homepage : '';

    drawer.innerHTML = `
      <div class="drawer__header">
        <div>
          <h2 class="drawer__title" id="drawer-repo-title">${escapeHtml(displayName)}</h2>
          <div class="drawer__stats tabular">
            ${repo.language ? `<span>${escapeHtml(repo.language)}</span>` : ''}
            <span>${icons.star(13)} ${compactNumber(repo.stars)} stars</span>
            <span>${icons.fork(13)} ${compactNumber(repo.forks)} forks</span>
            ${pushed ? `<span>Updated ${escapeHtml(pushed)}</span>` : ''}
          </div>
        </div>
        <button class="drawer__close" type="button" aria-label="Close repository details">
          ${icons.close(18)}
        </button>
      </div>
      <div class="drawer__actions">
        <a class="kinetic-btn kinetic-btn--primary" href="${escapeHtml(repo.url)}" target="_blank" rel="noopener noreferrer">
          Open on GitHub ${icons.arrowUpRight(14)}
        </a>
        ${
          safeHomepage
            ? `<a class="kinetic-btn kinetic-btn--quiet" href="${escapeHtml(safeHomepage)}" target="_blank" rel="noopener noreferrer">
                Live demo ${icons.globe(14)}
              </a>`
            : ''
        }
      </div>
      <div class="drawer__body">
        ${repo.description ? `<p class="project-row__desc" style="margin-bottom: 1.5rem;">${escapeHtml(repo.description)}</p>` : ''}
        <div class="drawer__skeleton" aria-label="Loading README">
          <span></span><span></span><span></span><span></span><span></span>
        </div>
      </div>
    `;

    drawer.querySelector('.drawer__close')?.addEventListener('click', close);

    drawer.hidden = false;
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('drawer-open');
    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      drawer.classList.add('is-open');
      drawer.querySelector('.drawer__close')?.focus();
    });

    const body = drawer.querySelector('.drawer__body');
    const { markdown, branch } = await fetchRepoReadme(username, repo.name, repo.defaultBranch || 'main');
    if (token !== requestToken || !body) return;

    if (!markdown) {
      body.innerHTML = `
        <div class="readme">
          ${repo.description ? `<p>${escapeHtml(repo.description)}</p>` : ''}
          <p style="color: var(--muted);">No README.md was found on branch <code>${escapeHtml(branch)}</code> for <code>${escapeHtml(username)}/${escapeHtml(repo.name)}</code>.</p>
          <p><a href="${escapeHtml(repo.url)}" target="_blank" rel="noopener noreferrer">Browse source files on GitHub</a></p>
        </div>
      `;
      return;
    }

    const rendered = marked.parse(markdown, { gfm: true, breaks: false });
    const clean = DOMPurify.sanitize(String(rendered), {
      USE_PROFILES: { html: true },
    });

    const wrapper = document.createElement('article');
    wrapper.className = 'readme';
    wrapper.innerHTML = clean;
    rewriteRelativeUrls(wrapper, username, repo.name, branch);
    body.replaceChildren(wrapper);
  };

  return { open, close };
}
