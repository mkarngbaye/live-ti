// Keeps the app working offline. Fresh code first, saved copy if there's no signal.
const C='live-t1',BIG=/\.(gz|woff2|png)$|ocr|zxing/;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','rules.js','eu.js','fda.js','read.js','products.js','foods.js','app.webmanifest','literata.woff2','hanken.woff2','schibsted.woff2','zxing.js','bars.js','pear-180.png','pear-512.png'])))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
// Product pictures are kept on the phone, so the shelf doesn't download them every time. Keeps the last 150.
const pic=async r=>{const c=await caches.open('live-pics'),h=await c.match(r.url);if(h)return h;const n=await fetch(r);if(n.ok||n.type==='opaque'){await c.put(r.url,n.clone()).catch(()=>{});const k=await c.keys();for(const o of k.slice(0,Math.max(0,k.length-150)))await c.delete(o)}return n};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&/^images\.open(food|beauty)facts\./.test(u.hostname)){e.respondWith(pic(e.request));return}if(e.request.method!=='GET'||u.origin!==location.origin||/\.bin$/.test(u.pathname))return; // food list pieces go straight to the web
  const net=()=>fetch(e.request,BIG.test(u.pathname)?{}:{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r});
  e.respondWith(BIG.test(u.pathname)?caches.match(e.request).then(r=>r||net()):net().catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});
