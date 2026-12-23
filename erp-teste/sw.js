/* sw.js — KHN Base. Deixa a página do painel abrir sem internet. Guarda só os arquivos do sistema; dado de cliente nunca passa por aqui. */
'use strict';
const VERSAO = '6458245e', NOME = 'khn-erp-' + VERSAO, PAGINA = 'painel/index.html', ARQUIVOS = ["painel/index.html","painel/manifest.webmanifest","icone.svg","sistema-painel.js?v=6458245e","sistema-painel.css?v=6458245e","tema.js?v=6458245e"];
const aqui = f => new URL(f, self.registration.scope).href;
self.addEventListener('install', ev => { ev.waitUntil(caches.open(NOME).then(c => c.addAll(ARQUIVOS.map(f => new Request(aqui(f), { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', ev => { ev.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('khn-erp-') && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', ev => {
  const p = ev.request, u = new URL(p.url);
  if (p.method !== 'GET' || !p.url.startsWith(self.registration.scope)) return;
  if (p.mode === 'navigate') {
    if (u.origin + u.pathname.replace(/index\.html$/, '') !== aqui(PAGINA).replace(/index\.html$/, '')) return;
    // Com internet vale a página nova. Sem resposta em 5 segundos, a guardada.
    ev.respondWith(new Promise(sim => {
      const guardada = () => caches.match(aqui(PAGINA)).then(r => sim(r || Response.error())), t = setTimeout(guardada, 5000);
      fetch(p).then(r => { clearTimeout(t); if (r.ok) sim(r); else guardada(); }, () => { clearTimeout(t); guardada(); });
    }));
    return;
  }
  ev.respondWith(caches.match(p).then(r => r || fetch(p)));
});
