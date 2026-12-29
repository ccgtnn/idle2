import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
// File-origin LocalStorage is browser-dependent and occasionally disappears on
// headless reload; use the exact standalone bytes on a stable origin for the
// persistence acceptance. FARM_FILE=1 still exercises the portable file URL.
const path=process.cwd()+'/dist-sandboxes/Fellaria-Farm.html'
const html=readFileSync(path),server=process.env.FARM_FILE?null:createServer((_,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)})
if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url=server?'http://127.0.0.1:'+server.address().port+'/farm.html':pathToFileURL(path).href
const freeKey='idle2.fellaria.farm',key='idle2.fellaria.campaign'
const near=readFileSync('tests/fixtures/farm-campaign-near-finish.json')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height] of [[320,568],[390,844],[1200,800]].filter(([w])=>!process.env.WIDTH||w===Number(process.env.WIDTH))){
  const c=await browser.newContext({viewport:{width,height},hasTouch:true})
  await c.addInitScript(()=>localStorage.setItem('idle2.fellaria.effects.v1','canvas'))
  const p=await c.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install()
  await p.goto(url);await p.locator('main.canvas-field').waitFor()
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+500))
  const b=name=>p.getByRole('button',{name,exact:true})
  const raw=key=>p.evaluate(k=>localStorage.getItem(k),key)
  const saved=async()=>JSON.parse(await raw(key))
  const menu=p.locator('article.campaign-menu')
  await b('Пауза').click()
  await b('Кампания · 5 испытаний').click()
  await menu.waitFor()
  const free=await raw(freeKey)
  assert(free)
  assert.equal(await menu.locator('[data-scenario]').count(),5)
  assert.equal(await menu.locator('[data-scenario]:disabled').count(),4)
  if(width===390)await p.screenshot({path:'/tmp/fellaria-campaign-menu.png'})
  await menu.locator('[data-scenario=market]').click()
  await b('Начать испытание').click()
  await b('Цели кампании').waitFor()
  assert.equal(await p.getByRole('button',{name:'Пасека',exact:true}).count(),0)
  assert.equal(await p.locator('main.paused').count(),0)
  await p.locator('footer button').nth(3).click()
  assert.equal(await b('Особые').count(),0)
  await b('Закрыть').click()
  const initial=(await saved()).run.data.farm.tick
  await b('Цели кампании').click()
  assert(await p.locator('article.scenario').isVisible())
  await p.clock.runFor(1400)
  assert((await saved()).run.data.farm.tick>initial)
  assert.equal(await raw(freeKey),free)
  await b('Закрыть').click()
  await b('Пауза').click()
  await b('Испытания кампании').click()
  await b('Вернуться на свободную ферму').click()
  assert.equal(await raw(freeKey),free)
  const campaignSaved=await raw(key)
  await p.reload()
  try{await p.locator('main.paused').waitFor({timeout:10000})}catch(error){console.error('Reload diagnostic',width,errors,await p.locator('main').count(),JSON.parse(await raw(freeKey))?.prefs,await p.locator('body').innerText());throw error}
  await b('Кампания · 5 испытаний').click()
  assert(await b('Продолжить испытание').isVisible())
  assert.equal(await raw(key),campaignSaved)
  await b('Продолжить испытание').click()
  await b('Цели кампании').waitFor()
  assert.equal((await saved()).run.data.farm.tick,JSON.parse(campaignSaved).run.data.farm.tick)
  await b('Пауза').click();await b('Испытания кампании').click()
  // Real near-finish fixture generated through actual farm commands; import the
  // independent campaign save, then allow the final shipment to return.
  await menu.locator('details.save-panel summary').click()
  await menu.locator('input[type=file]').setInputFiles({name:'campaign.json',mimeType:'application/json',buffer:near})
  await b('Подтвердить загрузку').click()
  assert.equal((await saved()).run.result,null)
  await b('Продолжить испытание').click()
  await p.clock.runFor(150)
  await menu.waitFor()
  const won=await saved()
  assert.equal(won.records.market.medal,'gold')
  assert.equal(won.run.result.kind,'won')
  assert.equal(await menu.locator('[data-scenario=dairy]').isEnabled(),true)
  const stopped=won.run.data.farm.tick
  await p.clock.runFor(1200)
  assert.equal((await saved()).run.data.farm.tick,stopped)
  assert.equal(await raw(freeKey),free)
  if(width===390)await p.screenshot({path:'/tmp/fellaria-campaign-win.png'})
  await menu.locator('[data-scenario=dairy]').click()
  await b('Начать испытание').click()
  const dairy=await saved()
  assert.equal(dairy.run.id,'dairy')
  assert(dairy.run.data.farm.animals.some(a=>a.cow))
  assert.equal(dairy.records.market.medal,'gold')
  assert.equal(await raw(freeKey),free)
  assert.deepEqual(errors,[])
  console.log('Campaign isolation, goal panel, reload, import, victory, next mission',width,height,'OK')
  await c.close()
 }
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve))}
