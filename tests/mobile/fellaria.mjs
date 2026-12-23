import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {preview} from 'vite'
import {chromium} from 'playwright-core'

const personal='idle2.diary.personal',lab='idle2.lab.fellaria.v1'
const browser=await chromium.launch({executablePath:process.env.CHROME})
const servers=[]
const base='http://127.0.0.1:4180/',sandbox='http://127.0.0.1:4181/'
try{
 for(const [port,outDir] of [[4180,'dist'],[4181,'dist-lab']]){
  servers.push(await preview({configFile:false,build:{outDir},preview:{host:'127.0.0.1',strictPort:true,port}}))
 }
 const page=await browser.newPage({isMobile:true,hasTouch:true})
 page.setDefaultTimeout(4500)
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(!r.isNavigationRequest())requests.push(r.url().slice(0,100))})
 await page.addInitScript(({personal,lab})=>{
  if(location.protocol!=='file:')Date.now=()=>1797997320000+performance.now()
  const other=location.port==='4181'?personal:lab
  const storage=Storage.prototype
  storage.setItem.call(localStorage,other,'private sentinel')
  window.cross=[]
  for(const op of ['getItem','setItem','removeItem','clear']){
   const fn=storage[op]
   storage[op]=function(...args){
    if(args[0]===other||op==='clear')window.cross.push(op)
    return fn.apply(this,args)
   }
  }
 },{personal,lab})
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 const enter=()=>click('Чемоданчик')
 const read=key=>page.evaluate(k=>localStorage.getItem(k),key)
 const isolated=async()=>assert.deepEqual(await page.evaluate(()=>window.cross),[])
 for(const height of [604,707,800]){
  await page.setViewportSize({width:360,height})
  await page.goto(base)
  const btn=await page.locator('.case').boundingBox()
  assert(btn.x>180&&btn.y+btn.height<=height&&btn.height>=44)
  await enter()
  assert.equal(await page.locator('main').evaluate(el=>el.scrollWidth),360)
  assert.equal(await page.getByText('Развитие').count(),0)
  await click('‹ Поляна')
  await isolated()
 }
 assert.equal(await read(personal),null)
 // Same synthetic night as the lab fixture, including row identity.
 await page.evaluate(key=>{
  const end=1797997320000
  localStorage.setItem(key,JSON.stringify({format:'idle2-diary',version:1,rows:[{kind:'sleep',id:1,date:'2026-12-23',start:end-492*60000,end}]}))
 },personal)
 await page.reload()
 async function action(key){
  await enter()
  await page.getByLabel('Силовая').check()
  await click('Добавить · Отжимания')
  await isolated()
  return JSON.parse(await read(key)).rows.find(r=>r.kind==='training')
 }
 const expected=await action(personal)
 assert.equal(expected.pushups,1)
 const saved=await read(personal)
 for(const url of ['diary.html','special.html']){
  await page.goto(base+url)
  assert(await page.getByLabel('Силовая').isChecked())
 }
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('Quota')}})
 await click('Добавить · Отжимания')
 await page.getByText(/Черновик не сохранён/).waitFor()
 await click('‹ Поляна');await enter()
 assert.equal(await page.locator('#pushups').inputValue(),'2')
 assert.equal(await read(personal),saved)
 await click('История')
 await page.locator('summary').click()
 const download=page.waitForEvent('download')
 await click('Скачать JSON')
 const buffer=readFileSync(await (await download).path())
 assert.equal(JSON.parse(buffer).rows[1].pushups,2)
 await page.reload()
 assert.equal(await page.locator('#pushups').inputValue(),'1')
 await click('История')
 await page.locator('summary').click()
 const upload=data=>page.locator('input[type=file]').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:data})
 await upload(Buffer.from('invalid'))
 await page.getByText(/Файл не подходит/).waitFor()
 assert.equal(await read(personal),saved)
 await upload(buffer)
 await click('Заменить дневник')
 await page.reload()
 assert.equal(await page.locator('#pushups').inputValue(),'2')
 await isolated()
 const restored=await read(personal)
 assert.deepEqual(JSON.parse(restored),JSON.parse(buffer))
 await page.goto(sandbox)
 assert.deepEqual(await action(lab),expected)
 await click('История')
 assert.equal(await page.locator('input[type=file]').count(),0)
 await click('Сброс')
 assert.equal(await read(lab),null)
 await isolated()
 await page.goto(base)
 assert.equal(await read(personal),restored)
 assert.deepEqual(requests,[])
 await page.goto(new URL('../../dist/index.html',import.meta.url).href)
 await enter()
 await page.getByLabel('Силовая').check()
 await page.getByText('Сохранено на устройстве',{exact:true}).waitFor()
 await page.reload()
 await enter()
 assert(await page.getByLabel('Силовая').isChecked())
 await isolated()
 assert.deepEqual(errors,[])
 console.log('Game + lab: 360×604/707/800, isolated origins, restart, failed write, draft export, v1 restore')
}finally{
 await browser.close()
 for(const server of servers)await server.close()
}
