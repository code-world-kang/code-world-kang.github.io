// 单独的缓存名与路径，不接管个人主页，不保存接口返回、金额、买入价或外部请求。
const prefix='etf-corner-mobile-';
const cacheName=prefix+'9e10040276ec3818';
const root=self.registration.scope;
const paths=['index.html','app-192.png','app-512.png','manifest.webmanifest'];
const keys=paths.map(p=>new URL(p,root).href);
self.addEventListener('install',e=>{
    e.waitUntil((async()=>{
        const store=await caches.open(cacheName);
        const results=await Promise.all(keys.map(url=>fetch(url,{cache:'reload',credentials:'omit',redirect:'error'})));
        if(!results.every(r=>r.ok) || !(await results[0].clone().text()).includes('data-version="9e10040276ec3818"'))throw Error('Deployment pending');
        await Promise.all(results.map((r,i)=>store.put(keys[i],r)));
        await self.skipWaiting();
    })());
});
self.addEventListener('activate',e=>{
    e.waitUntil((async()=>{
        const all=await caches.keys();
        await Promise.all(all.filter(s=>s.startsWith(prefix)&&s!==cacheName).map(s=>caches.delete(s)));
        await self.clients.claim();
    })());
});
self.addEventListener('fetch',e=>{
    const r=e.request;
    if(r.method!=='GET' || !r.url.startsWith(root))return;
    // 部分移动浏览器会把 #history 一并放入导航请求，离线时同样应命中入口。
    const path=r.url.split(/[?#]/)[0];
    const key=path===root?keys[0]:path;
    if(!keys.includes(key))return;
    e.respondWith(caches.open(cacheName).then(c=>c.match(key)).then(hit=>hit||fetch(r)));
});
