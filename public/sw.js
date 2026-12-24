// Shows one fixed line when something is new. The message carries no names, codes or results,
// because it can appear on a locked phone. Nothing is cached.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => e.waitUntil(self.registration.showNotification('Wifq', { body: 'There is something new on your page.', icon: '/icon-192.png', tag: 'wifq' })));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((tabs) => tabs[0] ? tabs[0].focus() : self.clients.openWindow('/')));
});
