// Keeps the app working offline. Fresh code first, saved copy if there's no signal.
const C='live-t1',BIG=/\.(gz|woff2|png)$|ocr|zxing/;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','rules.js','read.js','products.js','app.webmanifest','nunito.woff2','zxing.js','sun-180.png'])))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const net=()=>fetch(e.request,BIG.test(u.pathname)?{}:{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r});
  e.respondWith(BIG.test(u.pathname)?caches.match(e.request).then(r=>r||net()):net().catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});
