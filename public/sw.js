// Trocar VERSAO a cada publicação (junto com VERSAO em app.js e package.json): é o que dispara o aviso de versão nova.
const VERSAO = 'cajueiro-v1.11.0', FIXO = 'cajueiro-fixo-3';
// imagem trocada em icons, m, lugares ou fonts precisa de nome novo: o navegador guarda a antiga por 7 dias e devolve ela até para o cache novo
const APP = ['/', '/index.html', '/estilo.css', '/app.js', '/cena.js', '/maquetes.js', '/casario.js', '/agua.js', '/vida.js', '/volta.js', '/desenhos.js', '/cartas.js', '/regras.js', '/dados.js', '/creditos.html', '/creditos.js', '/404.html', '/offline.html', '/manifest.webmanifest'], PESADO = ['/vendor/three.js', '/fonts/lilita.woff2', '/fonts/nunito.woff2', '/icons/icon-192-v2.png', '/icons/logo-v2.webp'];
self.addEventListener('install', e => e.waitUntil(Promise.all([caches.open(VERSAO).then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))), caches.open(FIXO).then(c => c.addAll(PESADO))])));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO && k !== FIXO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'atualizar') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname === '/ws' || u.pathname === '/health') return;
  // bonecos, 3D, fontes e ícones: guardados na primeira vez. O resto vem sempre da mesma versão, sem misturar.
  if (/^\/(m|lugares|vendor|fonts|icons)\//.test(u.pathname)) return e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) { const c = n.clone(); caches.open(FIXO).then(x => x.put(e.request, c)); } return n; })));
  e.respondWith(caches.open(VERSAO).then(async c => await c.match(e.request, { ignoreSearch: u.pathname === '/' }) || fetch(e.request).catch(() => c.match('/offline.html'))));
});
