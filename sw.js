'use strict';
// Keep this portal independent of the manager app on the same GitHub Pages host.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate' || ['script','style'].includes(req.destination)) {
    event.respondWith(fetch(req, {cache:'no-cache'}));
  }
});
