const V='reise-3',SHELL=['./','index.html','app.css','app.js','speicher.js','config.js','daten.json','manifest.webmanifest','icon-180.png','leaflet/leaflet.js','leaflet/leaflet.css'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!=='bilder2').map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  // App: erst Netz, offline aus dem Speicher
  if(u.origin===location.origin)e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(V).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
  // Bilder und Schriften: einmal laden, dann auch offline da
  else if(/(^|\.)wikimedia\.org$|^fonts\.g/.test(u.hostname))e.respondWith(caches.open('bilder2').then(async c=>await c.match(e.request.url)||fetch(e.request.url,{mode:'cors',credentials:'omit'}).then(r=>{if(r.ok)e.waitUntil(c.put(e.request.url,r.clone()));return r})));
});
