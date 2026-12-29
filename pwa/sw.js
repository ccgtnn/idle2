const root=self.registration.scope
const prefix='fellaria:'+root+':'
const version=prefix+'__VERSION__'
const entry=root+'index.html'
const pages=new Set(['','index.html','special.html','diary.html'].map(name=>root+name))
const assets=['manifest.webmanifest','icon-192.png','icon-512.png'].map(name=>root+name)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll([entry,...assets].map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=req.url.split('?')[0]
 const page=pages.has(url)&&req.mode==='navigate'
 const cards=url===root+'cards.html'&&req.mode==='navigate'
 if(cards){event.respondWith((async()=>{
  const cache=await caches.open(version)
  try{const response=await fetch(req);if(response.ok)await cache.put(url,response.clone());return response}catch{return (await cache.match(url))||Response.error()}
 })());return}
 if(!page&&!assets.includes(url))return
 event.respondWith((async()=>{
  try{
   const response=await fetch(req,{cache:'no-cache'})
   if(response.ok||response.status<500)return response
  }catch{}
  return (await caches.match(page?entry:url,{cacheName:version}))||Response.error()
 })())
})
