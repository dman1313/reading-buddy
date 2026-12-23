/*
 * Reading Buddy runtime config.
 * Never put API keys or other secrets in this file: it is served to every browser.
 *
 * apiBase:
 *   ''                       Use the same address as the app. This is right when you run
 *                            `node backend/server.mjs` locally.
 *   'https://example.workers.dev'  A separately hosted Reading Buddy API, without a trailing slash.
 */
window.READING_BUDDY_CONFIG = {
  apiBase: '',
};
