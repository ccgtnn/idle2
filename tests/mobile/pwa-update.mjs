import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {once} from 'node:events'

// Use the actual settings UI in an isolated profile and small fixtures for cached releases.
export async function pwaUpdate(browser){
 const game=readFileSync('dist/index.html')
 const template=readFileSync('pwa/sw.js','utf8')
 let release='a',broken=false,navigations=0
 const requests=new Map()
 const shared='assets/portrait-Bc34sG42.webp',evicted='assets/ore-9b1kfT2s.webp'
 const server=createServer((req,res)=>{
  const path=req.url.split('?')[0].slice('/idle2/'.length)
  res.setHeader('Cache-Control','no-store')
  if(path==='sw.js'){
   res.setHeader('Content-Type','text/javascript')
   return res.end(template.replace('__VERSION__',release).replace('/*IMAGE_FILES*/',JSON.stringify([release+'.webp',shared,evicted]).slice(1,-1)))
  }
  if(path.endsWith('.webp'))requests.set(path,(requests.get(path)??0)+1)
  if(path.endsWith('.webp')&&broken){res.writeHead(503);return res.end()}
  if(!path||path.endsWith('.html')){
   if(req.headers['sec-fetch-mode']==='navigate')navigations++
   res.setHeader('Content-Type','text/html')
   if(!path&&release==='a')return res.end(game)
   return res.end('<title>'+release+'</title>')
  }
  res.end(release)
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const base='http://127.0.0.1:'+server.address().port+'/idle2/'
 const context=await browser.newContext({viewport:{width:360,height:640},hasTouch:true})
 const page=await context.newPage()
 page.setDefaultTimeout(10000)
 try{
  await page.goto(base)
  await page.evaluate(async()=>{
   const other=await caches.open('unrelated')
   await other.put('./c.webp',new Response('wrong scope'))
  })
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.getByLabel('Настройки профиля').tap()
  await page.getByText('Игра доступна без сети').waitFor()
  const notice=page.getByText(/Обновление готово/)
  assert.equal(await notice.count(),0)
  const update=()=>page.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready
   const found=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error("Worker update timed out")),15000)
    reg.onupdatefound=()=>{
     const worker=reg.installing
     worker.onstatechange=()=>{
      if(!["installed","redundant"].includes(worker.state))return
      clearTimeout(timer)
      resolve(worker.state)
     }
    }
   })
   await Promise.all([reg.update(),found])
   return found
  })
  release='b'
  broken=true
  assert.equal(await update(),'redundant')
  assert.equal(await notice.count(),0)
  const diary=await context.newPage()
  await diary.goto(base+'diary.html?from=menu')
  assert.equal(await diary.title(),'a')
  await diary.close()
  assert.deepEqual(await page.evaluate(()=>caches.keys()).then(keys=>keys.sort()),['fellaria:'+base+':a','unrelated'])
  assert.equal(await page.evaluate(async()=>await (await fetch('./a.webp')).text()),'a')
  broken=false
  assert.equal(await page.evaluate(async({base,evicted})=>{
   const cache=await caches.open('fellaria:'+base+':a')
   return cache.delete(base+evicted)
  },{base,evicted}),true)
  release='c'
  assert.equal(await update(),'installed')
  await notice.waitFor()
  assert.equal(requests.get(shared),1,'unchanged hashed image should be read from the installed release')
  assert.equal(requests.get(evicted),2,'missing image must be fetched again')
  await page.reload()
  assert.equal(await page.title(),'a')
  assert.equal(navigations,1)
  assert.equal(await page.evaluate(async()=>await (await fetch('./manifest.webmanifest')).text()),'a')
  // Leave the scope so the complete release can activate.
  await page.goto(new URL('/probe',base).href)
  await page.waitForFunction(async scope=>{
   const reg=await navigator.serviceWorker.getRegistration(scope)
   return !reg.waiting&&reg.active?.state==='activated'
  },base)
  await context.setOffline(true)
  for(const path of ['','index.html','special.html','diary.html']){
   await page.goto(base+path)
   assert.equal(await page.title(),'c')
  }
  assert.equal(await page.evaluate(async()=>await (await fetch('./c.webp')).text()),'c')
  for(const [name,value] of [[shared,'a'],[evicted,'c']]){
   assert.equal(await page.evaluate(async name=>(await fetch('./'+name)).text(),name),value)
  }
  assert.deepEqual(await page.evaluate(()=>caches.keys()).then(keys=>keys.sort()),['fellaria:'+base+':c','unrelated'])
 }finally{
  await context.close()
  server.close()
  server.closeAllConnections()
 }
}
