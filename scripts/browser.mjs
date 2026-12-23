import {names} from './modules.mjs'
import {chromium} from 'playwright-core'
import {build,preview} from 'vite'
import vue from '@vitejs/plugin-vue'
import {cpSync,rmSync,mkdtempSync,copyFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME})
const page=await browser.newPage({viewport:{width:360,height:800}})
page.setDefaultTimeout(4000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const requests=[]
page.on('request',r=>requests.push(new URL(r.url()).pathname.slice(1)))
async function serve(root,fn){
 const server=await preview({root,configFile:false,preview:{host:'127.0.0.1',port:0}})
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
   for(const path of ['core','modules/'+m,'style.css'])cpSync('src/'+path,root+'/src/'+path,{recursive:true})
   await build({configFile:false,plugins:[vue()],root,base:'./',logLevel:'error',build:{rollupOptions:{input:resolve(root,m+'.html')}}})
   await serve(root,base=>check(base,m))
  }finally{rmSync(root,{recursive:true,force:true})}
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
