/* A² — guarda as telas no aparelho para abrir sem internet. Os dados ficam em dados.js. */
const VERSAO = 'a2-2026-12-23-v3-7-2';
const ARQUIVOS = ['./', './index.html', './app.js', './calc.js', './dados.js', './projetos.js', './planilha.js', './jspdf.js', './config.js', './supabase.js', './fonte.woff2', './icone.png', './marca.png', './favicon.png', './icon-192.png', './apple-touch-icon.png', './manifest.webmanifest'];
const guardar = () => caches.open(VERSAO).then(c => Promise.all(ARQUIVOS.map(u => c.match(u).then(m => m || c.add(new Request(u, { cache: 'no-cache' })).catch(() => null)))));
self.addEventListener('install', e => { e.waitUntil(guardar().then(() => self.skipWaiting())); });
// só apaga versões antigas do próprio A²: o Oralis e o Bov Control usam o mesmo endereço
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('a2-') && k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'guardar') e.waitUntil(guardar()); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/previa/')) return;
  const rede = fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then(c => c.put(r, cp)); } return res; });
  const cop = () => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
  // internet muito lenta: depois de 4 s usa a cópia do aparelho
  e.respondWith(Promise.race([rede, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => cop().then(m => m.type === 'error' ? rede : m)));
});
