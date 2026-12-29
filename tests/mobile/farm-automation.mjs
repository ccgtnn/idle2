import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
const url='http://127.0.0.1/farm.html',key='idle2.fellaria.farm'
const body=readFileSync('dist-sandboxes/Fellaria-Farm.html')
try{
 for(const [width,height] of [[320,568],[390,844],[1200,800]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route(url,r=>r.fulfill({body,contentType:'text/html; charset=utf-8'}))
  const game=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8'))
  game.version=6;game.prefs={paused:false,wheat:false,muted:true}
  game.farm.ovenAuto=false
  await p.addInitScript(({key,game})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(game))},{key,game})
  await p.clock.install();await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+1000))
  await p.goto(url);await p.clock.runFor(400)
  const button=name=>p.getByRole('button',{name,exact:true})
  const click=async name=>{await p.clock.runFor(30);await button(name).click()}
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const panel=p.locator('article.store')
  const layout=async()=>assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight))
  await click('Склад');await click('Автоматизация')
  await layout()
  await p.screenshot({path:'/tmp/automation-'+width+'.png'})
  await click('Выше · Мельница')
  await click('Автоповтор · Пекарня')
  assert((await read()).farm.ovenAuto)
  await click('Запасы');await click('5')
  assert.equal((await read()).farm.automation.minimum.egg,5)
  await p.getByLabel('Товар для резерва').selectOption('flour')
  await click('2')
  await layout()
  await p.screenshot({path:'/tmp/reserves-'+width+'.png'})
  await click('Службы');await layout()
  await click('Автозаказы')
  const snap=await read()
  assert.equal(snap.version,7);assert.equal(snap.farm.route.kind,'orders')
  assert.equal(snap.farm.automation.order[0],'mill')
  await p.clock.runFor(1500)
  assert((await read()).farm.tick>snap.farm.tick)
  await click('Пауза')
  await p.reload();await click('Продолжить');await click('Склад');await click('Автоматизация')
  assert.equal(await panel.locator('[data-priority]').first().getAttribute('data-priority'),'mill')
  await click('Запасы')
  assert.equal(await panel.locator('[data-reserve]').count(),2)
  await click('Снять')
  assert.equal((await read()).farm.automation.minimum.egg,undefined)
  await click('Цеха');await panel.locator('[data-priority=oven] .op-title').click()
  assert.equal(await p.locator('article.oven').count(),1)
  assert.deepEqual(errors,[])
  console.log(width,'automation, v6 migration, toggles, reserves, clock, reload OK')
  await p.close()
 }
}finally{await browser.close()}
