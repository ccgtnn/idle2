import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
const html=readFileSync('dist-sandboxes/Fellaria-Farm.html'),key='idle2.fellaria.farm'
const server=createServer((_,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+'/farm.html'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height,graphics] of [[320,568,'css'],[390,844,'canvas'],[1200,800,'canvas']]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true})
  // Real older save; the unit strategy covers building from 60 coins.
  const game=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8')),f=game.farm
  game.version=4;game.prefs={muted:true,wheat:false,paused:false}
  f.autoSow=f.irrigation=f.ovenAuto=f.millAuto=f.dairyAuto=false
  f.enemy=null;f.cage=null;f.armed=false;f.pets={};f.route={kind:'off'};f.trip=0;f.payment=0;f.cargo={};f.delivery=null;f.guild.active=null;f.guild.auto=false
  f.stock={egg:4,flour:4,butter:2,fineFlour:2}
  await ctx.addInitScript(({key,game,graphics})=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(game))
   localStorage.setItem('idle2.fellaria.effects.v1',graphics)
  },{key,game,graphics})
  const p=await ctx.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install();await p.goto(url)
  await p.locator(graphics==='canvas'?'main.canvas-field':'main').waitFor()
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+500))
  const b=name=>p.getByRole('button',{name,exact:true})
  const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const panel=p.locator('article.apiary'),open=()=>b('Пасека').click()
  assert.equal(await p.locator('footer button').count(),5)
  const boxes=await p.locator('footer button').evaluateAll(els=>els.map(el=>({x:el.getBoundingClientRect().x,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height})))
  assert(boxes.every((r,i)=>r.w>=44&&r.h>=44&&(!i||r.x>=boxes[i-1].x+boxes[i-1].w-.5)))
  if(width===390)await p.screenshot({path:'/tmp/fellaria-apiary-footer.png'})
  await open();assert.equal(await panel.locator('[data-honey]').count(),3)
  if(width===390)await p.screenshot({path:'/tmp/fellaria-apiary-build.png'})
  const before=await saved()
  await b('Построить пасеку · 75 мон.').click()
  const built=await saved();assert.equal(built.version,7);assert.equal(built.farm.money,before.farm.money-75)
  assert.equal(built.farm.apiary.level,1)
  await panel.locator('[data-honey=meadowHoney] button').click()
  const started=await saved(),job=started.farm.apiary.job
  assert.equal(started.farm.money,built.farm.money-6);assert.equal(started.farm.water,built.farm.water-1)
  await b('Улучшить до II · 110 мон.').click()
  assert.deepEqual((await saved()).farm.apiary.job,job)
  await p.clock.runFor(1200)
  assert((await saved()).farm.tick>started.farm.tick)
  assert.equal(await p.locator('main.paused').count(),0)
  if(width===390)await p.screenshot({path:'/tmp/fellaria-apiary-active.png'})
  await b('Закрыть').click();await b('Пауза').click()
  const paused=await saved()
  await p.clock.runFor(1000);assert.equal((await saved()).farm.tick,paused.farm.tick)
  await p.reload();await b('Продолжить').waitFor({timeout:10000})
  assert.deepEqual((await saved()).farm.apiary.job,job)
  await b('Продолжить').click();await open()
  await p.clock.runFor((job.readyAt-paused.farm.tick)*100+200)
  assert(await b('Собрать мёд').isEnabled())
  if(width===390)await p.screenshot({path:'/tmp/fellaria-apiary-ready.png'})
  await b('Собрать мёд').click()
  const harvested=await saved();assert.equal(harvested.farm.stock.meadowHoney,1);assert.equal(harvested.farm.gathered.meadowHoney,1);assert.equal(harvested.farm.apiary.job,null)
  assert.equal(await b('Собрать мёд').count(),0)
  await b('Улучшить до III · 185 мон.').click();assert.equal((await saved()).farm.apiary.level,3)
  await panel.locator('[data-honey=buckwheatHoney] button').click()
  const next=await saved();assert.equal(next.farm.apiary.job.id,job.id+1)
  await b('Медовые рецепты в пекарне →').click()
  const oven=p.locator('article.oven')
  assert(await oven.locator('[data-recipe=honeyCake]').isVisible())
  await oven.locator('[data-recipe=honeyCake]').click()
  await p.clock.runFor(3500)
  const baked=await saved();assert((baked.farm.crafted.honeyCake??0)>0)
  assert.equal(baked.farm.stock.meadowHoney,0)
  await b('Закрыть').click()
  await p.locator('footer button').nth(3).click()
  const row=p.locator('article.cart .stock .line').filter({hasText:'Медовый кекс'})
  assert(await row.isVisible())
  await row.getByRole('button',{name:'+',exact:true}).click()
  await p.locator('article.cart .send').click()
  await p.clock.runFor(1100)
  const shipped=await saved()
  assert(shipped.farm.trip>0);assert.equal(shipped.farm.cargo.honeyCake,1)
  await p.clock.runFor(shipped.farm.trip*100+1100)
  assert.equal((await saved()).farm.sold.honeyCake,1)
  assert.deepEqual(errors,[])
  console.log('Apiary build, upgrade, live ticking, paused reload, gather, bake, sale',width,height,graphics,'OK')
  await ctx.close()
 }
}finally{await browser.close();server.close()}
