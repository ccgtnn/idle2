const root=self.registration.scope
const prefix='fellaria:'+root+':'
const version=prefix+'__VERSION__'
const entry=root+'index.html'
const pages=new Set(['','index.html','special.html','diary.html'].map(name=>root+name))
const assets=['manifest.webmanifest','icon-192.png','icon-512.png'].map(name=>root+name)
const images=new Set([/*IMAGE_FILES*/].map(name=>root+name))
// Only the build's content-hashed WebP URLs are immutable across releases.
async function cacheImages(cache){
 const previous=(await caches.keys()).find(key=>key.startsWith(prefix)&&key!==version)
 if(!previous)return cache.addAll([...images])
 const urls=[...images],missing=[]
 // Bound the number of open response bodies while copying to the new offline cache.
 for(let i=0;i<urls.length;i+=8){
  await Promise.all(urls.slice(i,i+8).map(async url=>{
   const hit=await caches.match(url,{cacheName:previous})
   if(hit?.ok)await cache.put(url,hit)
   else missing.push(url)
  }))
 }
 if(missing.length)await cache.addAll(missing)
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll([entry,...assets].map(url=>new Request(url,{cache:'reload'})))
 await cacheImages(cache)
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
