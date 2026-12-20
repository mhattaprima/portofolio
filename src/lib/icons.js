const svg = (paths, size = 16, extraClass = '') =>
  `<svg class="icon ${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const icons = {
  arrowUpRight: (size = 15) =>
    svg('<path d="M7 17 17 7"/><path d="M8 7h9v9"/>', size),
  arrowDownRight: (size = 15) =>
    svg('<path d="m7 7 10 10"/><path d="M17 8v9H8"/>', size),
  arrowDown: (size = 14) =>
    svg('<path d="M12 5v14"/><path d="m18 13-6 6-6-6"/>', size),
  refresh: (size = 13) =>
    svg('<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>', size),
  copy: (size = 14) =>
    svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', size),
  check: (size = 14) =>
    svg('<path d="m5 12 4.5 4.5L19 7"/>', size),
  close: (size = 18) =>
    svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', size),
  star: (size = 13) =>
    svg('<path d="m12 2.5 2.9 5.88 6.5.94-4.7 4.58 1.11 6.48L12 17.3l-5.81 3.08 1.11-6.48-4.7-4.58 6.5-.94z"/>', size),
  fork: (size = 13) =>
    svg('<circle cx="12" cy="18" r="2.5"/><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M18 8.5v1a3.5 3.5 0 0 1-3.5 3.5h-5A3.5 3.5 0 0 1 6 9.5v-1"/><path d="M12 13v2.5"/>', size),
  book: (size = 14) =>
    svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>', size),
  globe: (size = 14) =>
    svg('<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 1 0 18"/><path d="M12 3a13.5 13.5 0 0 0 0 18"/>', size),
  search: (size = 14) =>
    svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', size),
  github: (size = 14) =>
    svg('<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>', size),
  mail: (size = 14) =>
    svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', size),
  instagram: (size = 14) =>
    svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none"/>', size),
  linkedin: (size = 14) =>
    svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 11v5"/><path d="M8 8v.01"/><path d="M12 16v-5"/><path d="M16 16v-3a2 2 0 0 0-4 0"/>', size),
};
