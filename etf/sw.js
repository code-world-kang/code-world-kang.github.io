// 单独的缓存名与路径，不接管个人主页，不保存接口返回、金额、买入价或外部请求。
const prefix='etf-corner-mobile-';
const cacheName=prefix+'a2fb6b4ec9f452c0';
const root=self.registration.scope;
const paths=['index.html','app-192.png','app-512.png','manifest.webmanifest'];
const keys=paths.map(p=>new URL(p,root).href);
self.addEventListener('install',e=>{
    e.waitUntil((async()=>{
        // GitHub Pages 的普通入口可能仍命中上一版。下载时按构建号取文件，离线键保持不变。
        const opts={cache:'reload',credentials:'omit',redirect:'error'};
        const results=await Promise.all(keys.map(url=>fetch(url+'?v=a2fb6b4ec9f452c0',opts)));
        const valid=async r=>r.ok && (await r.clone().text()).includes('data-version="a2fb6b4ec9f452c0"');
        if(!(await valid(results[0]))){
            results[0]=await fetch(keys[0],opts);
            if(!(await valid(results[0])))throw Error('Deployment pending');
        }
        if(!results.every(r=>r.ok))throw Error('Deployment pending');
        const store=await caches.open(cacheName);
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
