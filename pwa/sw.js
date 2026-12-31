const root=self.registration.scope
const prefix='fellaria:'+root+':'
const version=prefix+'__VERSION__'
const entry=root+'index.html'
const pages=new Set(['','index.html','special.html','diary.html'].map(name=>root+name))
const assets=['manifest.webmanifest','icon-192.png','icon-512.png'].map(name=>root+name)
const images=new Set([/*IMAGE_FILES*/].map(name=>root+name))
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll([entry,...assets].map(url=>new Request(url,{cache:'reload'})))
 // Hashed images are immutable. Reuse the HTTP cache on upgrades.
 await cache.addAll([...images])
 // Let the current release serve its own clients until they close.
})().catch(async error=>{
 await caches.delete(version)
 throw error
})))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=req.url.split(/[?#]/)[0]
 const page=pages.has(url)&&req.mode==='navigate'
 const optionalPage=(url===root+'cards.html'||url===root+'forest-lights.html'||url===root+'garden.html')&&req.mode==='navigate'
 if(optionalPage||url.startsWith(root+'assets/cards-art/')){event.respondWith((async()=>{
  const cache=await caches.open(version)
  if(!optionalPage){const hit=await cache.match(url);if(hit)return hit}
  try{const response=await fetch(req);if(response.ok){try{await cache.put(url,response.clone())}catch{/* optional cache may be full */}}return response}catch{return (await cache.match(url))||Response.error()}
 })());return}
 if(images.has(url)){
  event.respondWith(caches.match(url,{cacheName:version}).then(hit=>hit||fetch(req)))
  return
 }
 if(!page&&!assets.includes(url))return
 // The shell and icons must belong to the same release as the cached images.
 event.respondWith(caches.match(page?entry:url,{cacheName:version}).then(hit=>hit||fetch(req)))
})
