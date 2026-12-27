/* Reading Buddy offline shell. Bump CACHE_VERSION whenever a shipped file changes. */
const CACHE_VERSION = 'v12';
const CACHE_NAME = 'reading-buddy-' + CACHE_VERSION;

// Cloudflare Workers Static Assets redirects /index.html to /, so cache and
// serve the document as './' instead. A cached redirect cannot answer a
// navigation request and would break offline reloads.
const APP_DOCUMENT = './';

const APP_SHELL = [
  APP_DOCUMENT,
  './styles.css',
  './tokens.css',
  './base.css',
  './config.js',
  './app.js',
  './manifest.webmanifest',
  './content/stories.json',
  './content/book-notes.json',
  './assets/grain.png',
  './assets/fibre.png',
  './assets/fonts/chillax-500.woff2',
  './assets/fonts/chillax-600.woff2',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png',
  './assets/video/7-keys-of-comprehension-poster.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((path) => new Request(path, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('reading-buddy-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API calls always go to the network and are never cached by the shell.
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return;

  // Let the browser handle video streaming and range requests directly.
  if (url.pathname.endsWith('.mp4')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches
        .open(CACHE_NAME)
        .then((cache) => cache.match(APP_DOCUMENT))
        .then((cached) => cached || fetch(request))
        .catch(() => caches.match(APP_DOCUMENT))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') return response;
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        return response;
      });
    })
  );
});
