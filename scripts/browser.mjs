import {recover} from '../tests/mobile/special-recovery.mjs'
import {setTime} from '../tests/mobile/time-field.mjs'
import {names,sandboxAssetFileNames} from './modules.mjs'
import {chromium} from 'playwright-core'
import {build,preview} from 'vite'
import vue from '@vitejs/plugin-vue'
import {readFileSync,cpSync,rmSync,mkdtempSync,copyFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME})
const page=await browser.newPage({viewport:{width:360,height:800}})
page.setDefaultTimeout(4000)
// Keep the sleep scenarios independent of CI's local time, including the sandboxed iframe.
await page.addInitScript(()=>{
 if(!/(special|diary)\.html$/i.test(location.pathname)&&location.href!=='about:srcdoc')return
 const hour=location.protocol==='file:'?'06':'15'
 const time=Date.parse('2026-12-23T'+hour+':00:00+05:00')
 Date.now=()=>time+Math.floor(performance.now())
})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const requests=[]
page.on('request',r=>requests.push(new URL(r.url()).pathname.slice(1)))
async function serve(root,fn){
 const server=await preview({root,build:{outDir:root==='.'?'dist-sandboxes':'dist'},configFile:false,preview:{host:'127.0.0.1',port:0}})
 try{await fn(server.resolvedUrls.local[0])}
 finally{await server.close()}
}
const click=text=>page.getByText(text,{exact:true}).click()
const see=text=>page.getByText(text,{exact:true}).waitFor()
async function check(base,m){
 requests.length=0
 await page.goto(base+m+'.html')
 const exercise=await import('../tests/mobile/'+m+'.mjs')
 await exercise.default({click,see,page})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360)
 if(m==='cards'){
  const art=requests.filter(path=>path.endsWith('.webp'))
  assert(art.length>0,'Card art must load from separate hosted assets')
  assert(art.every(path=>path.startsWith('assets/cards-art/')),'Card art must remain in the card module namespace')
 }
 for(const other of names.filter(name=>name!==m))
 for(const path of requests){
  assert(!path.includes(other),path)
  const modules=chunks[path]??[]
  assert(!modules.some(id=>id.includes('/modules/'+other+'/')),path)
 }
 console.log(m,requests)
}
const chunks={}
try{
 // Inspect the actual production chunks, including shared and preloaded chunks.
 await build({build:{emptyOutDir:false},logLevel:'error',plugins:[{name:'audit',generateBundle(_,bundle){
   for(const [name,out] of Object.entries(bundle))if(out.type==='chunk')chunks[name]=Object.keys(out.modules)
 }}]})
 await serve('.',async base=>{
  for(const m of names)await check(base,m)
  // Both URLs share the original diary snapshot on the same origin.
  await page.goto(base+'diary.html')
  await see('Чтение')
  assert.equal(await page.title(),'Pip-Boy · Idle II')
  await page.getByLabel('Силовая').check()
  await page.goto(base+'special.html')
  assert(await page.getByLabel('Силовая').isChecked())
  await page.goto(base+'session.html')
  await see('03:59')
  const burst=async button=>{
   const blocked=await page.getByText(button,{exact:true}).evaluate(async el=>{
    for(let i=0;i<10;i++)el.click()
    await Promise.resolve()
    return !document.querySelector('main a')?.hasAttribute('href')
   })
   assert(blocked)

   await page.locator('main[aria-busy=false] a[href]').waitFor()
  }
  await burst('+1 мин');await see('04:09');await see('10')
  await click('+1 час');await see('70')
  await click('Маяк');await burst('Зажечь маяк')
  await see('40');await see('10')
  await page.reload();await see('40');await see('10')
 })
 for(const m of names){
  const root=mkdtempSync(resolve('node_modules','test-idle-'))
  try{
   copyFileSync(m+'.html',root+'/'+m+'.html')
   if(m==='dungeon')for(const path of ['art/dungeon','art/ssr/huntresses/raina.webp','art/ssr/researchers/celestia.webp'])
    cpSync(path,root+'/'+path,{recursive:true})
   for(const path of ['core','modules/'+m,'style.css'])cpSync('src/'+path,root+'/src/'+path,{recursive:true})
   if(m==='heroes'||m==='summon'||m==='battle')cpSync('art',root+'/art',{recursive:true})
   if(m==='forest-lights'){
    for(const dir of ['art/forest-lights','src/apps/forest-lights'])cpSync(dir,root+'/'+dir,{recursive:true})
   }
   if(m==='garden')cpSync('art/garden',root+'/art/garden',{recursive:true})
   if(m==='cards'){cpSync('art/cards',root+'/art/cards',{recursive:true});cpSync('src/apps/cards',root+'/src/apps/cards',{recursive:true})}
   if(m==='defense'){
    copyFileSync('defense-preview.ts',root+'/defense-preview.ts')
    cpSync('src/apps/game/defense',root+'/src/apps/game/defense',{recursive:true})
   }
   await build({configFile:false,plugins:[vue()],root,base:'./',logLevel:'error',build:{rollupOptions:{input:resolve(root,m+'.html'),output:{assetFileNames:sandboxAssetFileNames}}}})
   await serve(root,base=>check(base,m))
  }finally{rmSync(root,{recursive:true,force:true})}
 }
 // Exercise the downloaded artifact with an incorrect transport encoding.
 const download=readFileSync('dist-sandboxes/Idle-II-Inventory.html')
 assert(download.subarray(0,1024).includes('<meta charset="utf-8">'))
 await page.route('https://offline.test/inventory',route=>route.fulfill({
  contentType:'text/html; charset=windows-1252',body:download
 }))
 await page.goto('https://offline.test/inventory')
 await see('Сундук героини SSR')
 await see('Ресурсы')
 for(const [width,height] of [[360,707],[412,650],[320,568]]){
  await page.setViewportSize({width,height})
  const tiles=await page.locator('.grid button').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().toJSON()))
  assert.equal(tiles.length,25)
  if(width===360)assert(await page.locator(".grid").evaluate(el=>el.scrollHeight<=el.clientHeight))
  for(const [i,t] of tiles.entries()){
   assert(t.left>=0 && t.right<=width)
   if(i>=5)assert(t.top>tiles[i-5].bottom,'Inventory rows overlap')
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
 }
 // Local HTML previews can run scripts while blocking native form submission.
 await page.setViewportSize({width:360,height:707})
 await page.setContent('<iframe sandbox="allow-scripts" width="350" height="690"></iframe>')
 await page.locator('iframe').evaluate((frame,html)=>{frame.srcdoc=html},
   readFileSync('dist-sandboxes/Idle-II-special.html','utf8'))
 const special=page.frameLocator('iframe')
 const sleep=special.locator('.tile').first()
 for(const [bed,expected] of [['23:10','23:10 – 08:30'],['01:45','01:45 – 08:30']]){
  await sleep.click()
  await setTime(special,'Отбой',bed)
  await special.getByText('Сохранить',{exact:true}).click()
  await sleep.getByText(expected,{exact:true}).waitFor()
 }
 await special.getByText('История',{exact:true}).click()
 await special.getByText(/^Сон · 01:45 – 08:30/).waitFor()
 assert.equal(await special.getByText(/^Сон ·/).count(),1)
 await special.getByText(/Только сеанс/).waitFor()
 // The standalone file must survive reopening, and stale edits must not overwrite another tab.
 const url=new URL('../dist-sandboxes/Idle-II-special.html',import.meta.url).href
 assert(readFileSync('dist-sandboxes/Idle-II-special.html').subarray(0,1024).includes('<meta charset="utf-8">'))
 await page.goto(url)
 await page.getByLabel('Силовая').check()
 await see('Сохранено на устройстве')
 await page.goto('about:blank')
 await page.goto(url)
 assert(await page.getByLabel('Силовая').isChecked())
 await page.evaluate(()=>localStorage.setItem('idle2.diary.personal','broken'))
 await page.getByLabel('Силовая').uncheck()
 await see('Конфликт · скачайте копию в истории')
 await page.reload()
 await see('Только сеанс · восстановите копию в истории')
 await page.getByLabel('Силовая').check()
 assert.equal(await page.evaluate(()=>localStorage.getItem('idle2.diary.personal')),'broken')
 await recover({page,click,see})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
