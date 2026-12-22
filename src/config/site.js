export const SITE_CONFIG = {
  // Primary GitHub username (can also be overridden via ?username=... in URL)
  username: 'mhattaprima',
  // Fallback display metadata when GitHub fields are empty
  defaultName: 'Muhammad Hatta',
  defaultBio: 'Building interactive web apps, Flutter mobile tools, and IoT interfaces in public.',
  defaultLocation: 'Indonesia',
  timeZone: 'Asia/Jakarta',
  timeZoneLabel: 'WIB',
  // Optional contact email & social URLs (leave blank to rely on GitHub profile fields only)
  contactEmail: '',
  extraLinks: [],
  // Optional max number of featured projects shown before "Show all repositories"
  featuredLimit: 7,
  // Repository names to hide from the portfolio UI (case-insensitive)
  hiddenRepos: [],
  // Client cache lifetime for live GitHub API lookups (minutes)
  cacheTtlMinutes: 360,
  // Factual fallback notes shown only while a repo's GitHub description is empty
  repoNotes: {
    portofolio:
      'Personal GitHub-synced developer portfolio built with Vite and vanilla JavaScript.',
    AutoPas:
      'Mobile workshop cashier app (Flutter, Supabase, WhatsApp wa.me) for Teaching Factory TKRO SMK Negeri Pasirian (Widya Margatama).',
    'archipelago-hatta':
      'Archipelago Hatta — interactive 3D paper-cut island portfolio built with Three.js and Vite.',
    'web-blynk':
      'ESP8266 relay control web interface for IoT switching.',
    'Biodata-Alkhawarizmi':
      'Static web biography showcase covering Al-Khawarizmi, algebra, Arabic numerals, Baghdad, and Bayt al-Hikma.',
  },
  // Verified credit from the adapted Kinetic Editorial layout
  credits: {
    adaptedFromName: 'Oluwadare Oluwaseyi',
    adaptedFromUrl: 'https://github.com/oluwadareseyi/folio-v2',
    designByName: 'Isaac Fayemi',
    designByUrl: 'https://fayemi.design/',
  },
};
