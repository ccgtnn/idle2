import {forestIntegration} from './forest-lights.mjs'
import {gardenIntegration} from './garden-integration.mjs'
import {cardsIntegration} from './cards-integration.mjs'
import {blockedUpgrade} from './blocked-upgrade.mjs'
import {ledgerPages} from './ledger.mjs'
import {atlasFlow} from './atlas.mjs'
import {relicFlow} from './relic.mjs'
import {forgeFlow,forgeLab} from './forge.mjs'
import {salvagePages} from "./salvage.mjs"
import {chaptersFlow} from './chapters.mjs'
import {starterFlow} from './starter.mjs'
import {depths} from "./depths.mjs"
import {albumFlow} from './album.mjs'
import {pwaUpdate} from "./pwa-update.mjs"
import {meetingFlow} from './meeting.mjs'
import {recruitFlow} from './recruit.mjs'
import {transfer} from './transfer.mjs'
import {diaryMidnight} from './diary-midnight.mjs'
import {diaryReplay} from './diary-replay.mjs'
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
 const demo=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 demo.setDefaultTimeout(6000)
 await demo.goto(sandbox)
 await demo.getByRole('button',{name:'Дом',exact:true}).click()
 await demo.getByText('Примерка назначений · без сохранения').click()
 const previewHouse=demo.locator('details.preview')
 const assign=async name=>{
  const picker=previewHouse.locator('details')
  if(!await picker.evaluate(d=>d.open))await picker.locator('summary').click()
  await picker.getByRole('button',{name:'Назначить · '+name}).click()
 }
 await assign('Селестия')
 await previewHouse.getByText('За час · 144 золота и 12 древесины').waitFor()
 await previewHouse.getByRole('button',{name:'Дом 2'}).click()
 await assign('Райна')
 await assign('Селестия')
 await previewHouse.getByText('За час · 210 золота и 17,5 древесины').waitFor()
 await previewHouse.getByRole('button',{name:'Освободить · Райна'}).click()
 await previewHouse.getByText('За час · 180 золота и 15 древесины').waitFor()
 assert.ok(await previewHouse.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 await demo.close()
 await cardsIntegration(browser,base)
 await forestIntegration(browser,base)
 if(process.env.VITE_GARDEN!=='off')await gardenIntegration(browser,base)
 await transfer(browser,base)
 await diaryReplay(browser,base)
 await diaryMidnight(browser,base)
 await starterFlow(browser,base)
 await forgeFlow(browser,base)
 await relicFlow(browser,base)
 await forgeLab(browser,sandbox)
 await salvagePages(browser,base)
 await chaptersFlow(browser,base)
 await recruitFlow(browser,base)
 await depths(browser,base)
 await meetingFlow(browser,base)
 await albumFlow(browser,base)
 await pwaUpdate(browser)
 await atlasFlow(browser,base)
 const town=await browser.newPage({viewport:{width:360,height:604},isMobile:true,hasTouch:true})
 town.setDefaultTimeout(6000)
 await town.addInitScript(()=>{
  Date.now=()=>1797997320000+Number(sessionStorage.getItem('elapsed')||0)
  if(sessionStorage.getItem('elapsed'))localStorage.setItem('idle2.game.departure','1797997320000')
  window.taps=0
  HTMLMediaElement.prototype.play=function(){window.taps++;return Promise.resolve()}
 })
 const openHouse=async()=>{
  await town.getByRole('button',{name:'Поселение',exact:true}).click()
  await town.getByRole('button',{name:/Главный дом/}).click()
 }
 await town.goto(base)
 await openHouse()
 await town.getByText('Построить бесплатно',{exact:true}).click()
 await town.getByText('Дом построен',{exact:true}).waitFor()
 await town.getByText('До улучшения · 04:00:00',{exact:true}).waitFor()
 assert.equal(await town.locator('.burst i').count(),22)
 assert.equal(await town.evaluate(()=>window.taps),1)
 await town.evaluate(()=>sessionStorage.setItem('elapsed','864000000'))
 await town.reload()
 await town.locator('#income').click()
 await town.getByText('Вне игры · 240:00:00',{exact:true}).waitFor()
 await town.getByText('С начала накопления · 240:00:00',{exact:true}).waitFor()
 await town.getByText(/Добыча за 168:00:00/).waitFor()
 await town.getByRole('button',{name:'Собрать',exact:true}).click()
 await town.getByText(/Доход собран/).waitFor()
 assert.equal(await town.evaluate(()=>window.taps),0)
 assert.equal(await town.getByText(/Запишите сон, тренировку/).count(),0)
 await town.evaluate(()=>{
  const put=IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put=function(){
   IDBObjectStore.prototype.put=put
   throw Error('Сбой записи дома')
  }
 })
 const upgrade=town.getByRole('button',{name:/Улучшить за/})
 await upgrade.click()
 await town.getByText('Сбой записи дома',{exact:true}).waitFor()
 assert.equal(await town.evaluate(()=>window.taps),0)
 assert.equal(await town.locator('.burst').count(),0)
 await upgrade.click()
 await town.getByText(/Дом улучшен/).waitFor()
 assert.equal(await town.evaluate(()=>window.taps),1)
 await town.reload()
 await openHouse()
 await town.getByText('Уровень II',{exact:true}).waitFor()
 assert.equal(await town.getByText('Построить бесплатно').count(),0)
 await town.setViewportSize({width:320,height:568})
 await town.reload()
 await town.getByRole('button',{name:'Золото 19680',exact:true}).waitFor()
 const bag=town.locator('dialog[open]')
 await town.locator('#funds button').first().click()
 assert.equal(await bag.locator('h3').innerText(),'Золото')
 assert.equal(await bag.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
 for(const [width,height] of [[360,707],[360,604],[320,568]]){
  await town.setViewportSize({width,height})
  assert.ok(await bag.evaluate(el=>{
   const box=el.querySelector('.vault-body')
   return box.scrollWidth<=box.clientWidth+1&&el.clientHeight>400&&
    Array.from(el.querySelectorAll('.filters button,header button')).every(b=>b.scrollWidth<=b.clientWidth+1&&b.clientHeight>=42)&&
    getComputedStyle(el.querySelector('.gilt'),'::before').borderImageSource.includes('svg')
  }), 'vault '+width+'x'+height)
 }
 await bag.getByText('Сундуки',{exact:true}).click()
 await bag.getByText('В этой категории пока пусто.').waitFor()
 await bag.getByText('Ресурсы',{exact:true}).click()
 await bag.locator('[data-item=wood]').click()
 await bag.getByText('История предмета ›').click()
 await bag.getByText('Сбор добычи').waitFor()
 assert.equal(await bag.locator('.filters').isVisible(),false)
 assert.equal(await bag.locator('article').count(),2)
 assert.equal(await bag.locator('.cost [data-item=wood] b').innerText(),'−40')
 await bag.getByRole('button',{name:'Pip-Boy',exact:true}).click()
 await bag.getByText('Пока нет операций.').waitFor()
 await bag.getByRole('button',{name:'Закрыть'}).click()
 const widths=await town.locator('#funds button').evaluateAll(buttons=>buttons.map(b=>{
  b.lastChild.textContent='999М'
  return [b.scrollWidth,b.clientWidth,b.scrollHeight,b.clientHeight]
 }))
 assert.equal(widths.length,4)
 for(const [w,c,h,d] of widths)assert.ok(w<=c+1&&h<=d+1,JSON.stringify(widths))
 await ledgerPages(town)
 await blockedUpgrade(browser,base)
 await town.close()
 const context=await browser.newContext({isMobile:true,hasTouch:true})
 const page=await context.newPage()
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
 await page.route(base+'fixture.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
 async function fixture(raw){
  await page.goto(base+'fixture.html')
  await page.evaluate(([key,text])=>new Promise((resolve,reject)=>{
   localStorage.setItem(key,text)
   const req=indexedDB.deleteDatabase('idle2.game.v2')
   req.onsuccess=()=>resolve()
   req.onerror=()=>reject(req.error)
  }),[personal,raw])
 }
 const state=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open(location.port==='4181'?'idle2.lab.progress.v2':'idle2.game.v2')
  req.onsuccess=()=>{
   const db=req.result,r=db.transaction('records').objectStore('records').get('current')
   r.onsuccess=()=>{db.close();resolve(r.result)}
   r.onerror=()=>reject(r.error)
  }
 }))
 const savedStatus=()=>page.getByText('Сохранено на устройстве',{exact:true}).waitFor()
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 const enter=()=>click('Pip-Boy')
 const read=key=>page.evaluate(k=>localStorage.getItem(k),key)
 const isolated=async()=>assert.deepEqual(await page.evaluate(()=>window.cross),[])
 for(const height of [604,707,800]){
  await page.setViewportSize({width:360,height})
  await page.goto(base)
  const scene=page.locator('.scene img')
  await scene.evaluate(img=>img.decode())
  assert(await scene.evaluate(img=>img.naturalWidth>0&&img.src.startsWith('data:image/webp;')&&
   img.clientWidth===innerWidth&&img.clientHeight===innerHeight))
  const btn=await page.locator('.case').boundingBox()
  assert(btn.x<90&&btn.y+btn.height<=height&&btn.height>=44)
  await enter()
  assert.equal(await page.locator('main').evaluate(el=>el.scrollWidth),360)
  assert.equal(await page.getByText('Развитие').count(),0)
  await click('‹ Поляна')
  await isolated()
 }
 assert.equal(await read(personal),null)
 // Same synthetic night as the lab fixture, including row identity.
 const end=1797997320000
 const baseline=JSON.stringify({format:'idle2-diary',version:1,rows:[{kind:'sleep',id:1,date:'2026-12-23',start:end-492*60000,end}]})
 await fixture(baseline)
 await page.goto(base)
 async function action(key){
  await enter()
  await page.getByLabel('Силовая').check()
  await click('Добавить · Отжимания')
  await isolated()
  await savedStatus()
  const result=await state()
  assert.equal(result.wallet.crystals,401)
  assert.equal(result.recent.length,2)
  return result.rows.find(r=>r.kind==='training')
 }
 const expected=await action(personal)
 assert.equal(expected.pushups,1)
 const saved=await read(personal)
 assert.equal(saved,baseline)
 await click('‹ Поляна')
 await click('Инвентарь')
 assert.equal(await page.locator('dialog [data-item=crystals] b').first().innerText(),'401')
 await click('Закрыть')
 for(const url of ['diary.html','special.html']){
  await page.goto(base+url)
  assert(await page.getByLabel('Силовая').isChecked())
 }
 await page.evaluate(()=>{IDBObjectStore.prototype.put=()=>{throw new DOMException('Quota','QuotaExceededError')}})
 await click('Добавить · Отжимания')
 await page.getByText(/Черновик не сохранён/).waitFor()
 await click('‹ Поляна');await enter()
 assert.equal(await page.locator('#pushups').inputValue(),'2')
 assert.equal(await read(personal),saved)
 await click('История')
 await page.locator('summary').click()
 const download=page.waitForEvent('download')
 await click('Скачать несохранённый черновик (JSON)')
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
 await savedStatus()
 await page.reload()
 assert.equal(await page.locator('#pushups').inputValue(),'2')
 await isolated()
 const restored=await read(personal)
 assert.equal(restored,baseline)
 assert.deepEqual((await state()).rows,JSON.parse(buffer).rows)
 assert.equal((await state()).wallet.crystals,401)
 await click('Добавить · Отжимания')
 await savedStatus()
 assert.equal((await state()).wallet.crystals,402)
 // Another tab commits while this tab still has three pushups.
 const writer=await context.newPage()
 await writer.addInitScript(()=>{Date.now=()=>1797997320000+performance.now()})
 await writer.goto(base+'diary.html')
 await writer.getByRole('button',{name:'Добавить · Отжимания'}).click()
 await writer.getByText('Сохранено на устройстве',{exact:true}).waitFor()
 await writer.close()
 const committed=await state()
 // Let the previous successful award finish its exit transition before testing the conflict.
 await page.locator('.award').waitFor({state:'detached',timeout:8000})
 await click('Убавить · Отжимания')
 await page.locator('footer').getByText(/Другая вкладка/).waitFor()
 await click('История')
 const discard='Отменить черновик и загрузить актуальные записи'
 await click(discard)
 await click('Оставить черновик')
 await page.locator('summary').click()
 const exported=await downloadText('Скачать несохранённый черновик (JSON)','Idle-II-draft-')
 assert.equal(JSON.parse(exported).rows[1].pushups,2)
 await click(discard)
 await click('Удалить черновик и загрузить записи')
 await page.getByText('Актуальные записи загружены',{exact:true}).waitFor()
 assert.deepEqual(await state(),committed)
 assert.equal(await page.locator('.award').count(),0)
 await click('Сегодня')
 assert.equal(await page.locator('#pushups').inputValue(),'4')
 await click('Добавить · Отжимания')
 await savedStatus()
 assert.equal((await state()).wallet.crystals,committed.wallet.crystals+1)
 await page.goto(sandbox)
 assert.deepEqual(await action(lab),expected)
 await click('История')
 assert.equal(await page.locator('input[type=file]').count(),0)
 await click('Сброс')
 await page.locator('.case').waitFor()
 assert.equal(await read(lab),null)
 await isolated()
 await page.goto(base)
 assert.equal(await read(personal),restored)
 // Neither a corrupt snapshot nor an unsupported version is an empty v1 diary.
 const draftLabel='Скачать несохранённый черновик (JSON)'
 async function downloadText(label,prefix){
  const pending=page.waitForEvent('download')
  await click(label)
  const file=await pending
  assert(file.suggestedFilename().startsWith(prefix))
  return readFileSync(await file.path(),'utf8')
 }
 for(const original of ['{сломано', '{"format":"idle2-diary","version":2,"rows":[],"extra":"Будущее"}\n']){
  await fixture(original)
  await page.goto(base+'diary.html')
  await click('История')
  const buttons=page.locator('details button')
  assert.deepEqual(await buttons.allTextContents(),['Скачать исходный файл'])
  assert.equal(await downloadText('Скачать исходный файл','Idle-II-original-'),original)
  await click('Сегодня')
  await page.getByLabel('Силовая').check()
  await click('История')
  assert.deepEqual(await buttons.allTextContents(),['Скачать исходный файл',draftLabel])
  assert.equal(await downloadText('Скачать исходный файл','Idle-II-original-'),original)
  const draft=JSON.parse(await downloadText(draftLabel,'Idle-II-draft-'))
  assert.equal(draft.rows[0].strength,true)
  assert.equal(await read(personal),original)
 }
 const full=JSON.stringify({format:'idle2-diary',version:1,rows:[{
  id:Number.MAX_SAFE_INTEGER-1,kind:'task',title:'Лимит',done:false,importance:1,date:'2026-12-23'
 }]})
 await fixture(full)
 await page.goto(base+'diary.html')
 await page.getByLabel('Силовая').click()
 await page.getByText(/Закончились номера/).waitFor()
 assert.equal(await page.getByLabel('Силовая').isChecked(),false)
 assert.equal(await read(personal),full)
 await isolated()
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
