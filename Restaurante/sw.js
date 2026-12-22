// Paddok CC: recibe los avisos aunque la app este cerrada o el celular bloqueado. No guarda paginas.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  const tag = d.tag || 'paddok', base = tag.split('-')[0];
  e.waitUntil((async () => {
    // el recordatorio quita al anterior de la misma mesa: suena otra vez sin llenar la pantalla
    try { (await self.registration.getNotifications()).forEach((n) => { if (n.tag !== tag && n.tag.split('-')[0] === base) n.close(); }); } catch (x) {}
    await self.registration.showNotification(d.titulo || 'Paddok', {
    body: d.cuerpo || '', tag, renotify: true, icon: 'icono-192.png', badge: 'icono-192.png', lang: 'es-MX',
    vibrate: d.urgente ? [300, 100, 300, 100, 300] : [200, 80, 200], requireInteraction: Boolean(d.urgente), data: { mesa: d.mesa || null }
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const mesa = e.notification.data && e.notification.data.mesa;
  e.waitUntil((async () => {
    const l = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((c) => c.url.includes('personal.html'));
    if (l[0]) { try { await l[0].focus(); } catch (x) {} l[0].postMessage({ paddok: 'mesa', mesa }); return; }
    await self.clients.openWindow('personal.html' + (mesa ? '?mesa=' + encodeURIComponent(mesa) : ''));
  })());
});
