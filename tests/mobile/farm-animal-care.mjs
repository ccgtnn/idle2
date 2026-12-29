import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
// Use a stable origin for persistence; FARM_FILE=1 tests the portable file URL.
const path=process.cwd()+'/dist-sandboxes/Fellaria-Farm.html'
const html=readFileSync(path),server=process.env.FARM_FILE?null:createServer((_,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)})
if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url=server?'http://127.0.0.1:'+server.address().port+'/farm.html':pathToFileURL(path).href,key='idle2.fellaria.farm'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height] of [[320,568],[390,844],[1200,800]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true})
  const game=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8')),s=game.farm
  game.prefs={muted:true,wheat:false,paused:false}
  s.autoSow=false;s.irrigation=false;s.enemy=null;s.cage=null;s.armed=false
  // A full herd in one case; this tests the management path without free test money in production.
  if(width===390)while(s.animals.length<7){
   const id=++s.serial
   s.animals.push({id,cow:id%2===0,x:30+(id%3)*18,y:42+Math.floor(id/3)*9,dir:1,frame:id%2===0?16:4,mood:'look',satiety:0,hunger:0,rest:0})
  }
  await ctx.addInitScript(({key,game})=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(game))
   localStorage.setItem('idle2.fellaria.effects.v1','canvas')
  },{key,game})
  const p=await ctx.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install()
  await p.goto(url);await p.locator('main.canvas-field').waitFor()
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+250))
  const b=name=>p.getByRole('button',{name,exact:true})
  const saved=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  const first=s.animals[0],second=s.animals[1]
  await p.locator('footer button').nth(1).click()
  const shop=p.locator('article.shop')
  assert(await shop.isVisible())
  if(s.animals.length===7)assert(await b('Корова · 60').isDisabled())
  await b('Стадо · '+s.animals.length+'/7').click()
  assert.equal(await p.locator('[data-animal]').count(),s.animals.length)
  // Simulation is live in the shop.
  const tick=(await saved()).farm.tick
  await p.clock.runFor(1200)
  assert((await saved()).farm.tick>tick)
  await p.locator('[data-animal="'+first.id+'"]').click()
  const before=await saved()
  await p.getByRole('button',{name:/^Экономная/}).click()
  assert.equal((await saved()).farm.animals[0].trait,undefined) // preview is not purchase
  await b('Отмена').click()
  await p.getByRole('button',{name:/^Экономная/}).click()
  await b('Обучить').click()
  const trained=await saved()
  assert.equal(trained.version,7)
  assert.equal(trained.farm.animals.find(a=>a.id===first.id).trait,'efficient')
  assert.equal(trained.farm.money,before.farm.money-(first.cow?120:80))
  assert.equal(await p.getByRole('button',{name:/^Экономная/}).count(),0)
  assert(await shop.getByText(/Экономная · 3 за корм/).isVisible())
  if(width===390)await p.screenshot({path:'/tmp/fellaria-herd-trained.png'})
  await b('← Всё стадо').click()
  await p.locator('[data-animal="'+second.id+'"]').click()
  const preSale=await saved()
  await p.getByRole('button',{name:/^Продать ·/}).click()
  assert.equal((await saved()).farm.animals.length,s.animals.length)
  await b('Отмена').click()
  await p.getByRole('button',{name:/^Продать ·/}).click()
  await b('Подтвердить продажу').click()
  const after=await saved()
  assert.equal(after.farm.animals.length,s.animals.length-1)
  assert.equal(after.farm.animals.some(a=>a.id===second.id),false)
  assert.equal(after.farm.money,preSale.farm.money+(second.cow?30:20))
  assert.equal(after.farm.revenue,preSale.farm.revenue)
  await b('Покупка').click()
  await b('Корова · 60').click()
  assert.equal(await shop.count(),0)
  await p.clock.runFor(1100)
  assert.equal((await saved()).farm.animals.length,s.animals.length)
  await b('Пауза').click()
  await p.reload()
  try{await p.locator('main.paused').waitFor({timeout:10000})}catch(error){console.error('Reload diagnostic',width,errors,(await saved())?.prefs,await p.locator('body').innerText());throw error}
  assert.equal((await saved()).farm.animals.find(a=>a.id===first.id).trait,'efficient')
  assert.equal((await saved()).farm.animals.some(a=>a.id===second.id),false)
  await b('Продолжить').click()
  await p.locator('footer button').nth(1).click()
  await b('Стадо · '+s.animals.length+'/7').click()
  await p.locator('[data-animal="'+first.id+'"]').click()
  assert(await shop.getByText(/Экономная · 3 за корм/).isVisible())
  assert.deepEqual(errors,[])
  console.log('Herd – training, sale, full slots, live simulation and migrated save',width,height,'OK')
  await ctx.close()
 }
}finally{await browser.close();if(server)server.close()}
