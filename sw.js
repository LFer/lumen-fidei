/* Lumen Fidei · service worker.
   Páginas: primero la red, si no hay conexión la copia guardada.
   Estilos y scripts del sitio: también primero la red, para que los cambios se vean enseguida.
   Imágenes y fuentes: la copia guardada al instante y se renueva por detrás.
   Los audios no se guardan: van siempre a la red (el navegador los pide por rangos). */
const V='lf-v2';
const PRE=['/','/assets/escuchar.css','/assets/escuchar.js','/icons/icon.svg','/icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(PRE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||r.headers.has('range')||/\.(mp3|m4a|ogg)$/i.test(u.pathname))return;
  if(r.mode==='navigate'||(u.origin===location.origin&&/\.(js|css|webmanifest)$/.test(u.pathname))){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res;})
      .catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('/'):Response.error()))));
    return;
  }
  if(u.origin!==location.origin&&!/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return;
  e.respondWith(caches.match(r).then(m=>{
    const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(V).then(x=>x.put(r,c));}return res;});
    return m?(net.catch(()=>{}),m):net;}));
});
