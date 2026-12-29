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
  const game=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8')),f=game.farm
  game.version=5;game.prefs={muted:true,wheat:false,paused:false}
  f.autoSow=f.irrigation=f.ovenAuto=f.millAuto=f.dairyAuto=false
  f.enemy=null;f.cage=null;f.armed=false;f.pets={};f.route={kind:'off'};f.trip=0;f.payment=0;f.cargo={};f.delivery=null;f.guild.active=null;f.guild.auto=false
  f.jobs={};f.waiting={};f.stock={twins:1,meadowHoney:1,honeyCake:1,egg:2}
  f.apiary={level:1,serial:2,job:null}
  await ctx.addInitScript(({key,game,graphics})=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(game))
   localStorage.setItem('idle2.fellaria.effects.v1',graphics)
  },{key,game,graphics})
  const p=await ctx.newPage(),errors=[]
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install();await p.goto(url)
  await p.locator(graphics==='canvas'?'main.canvas-field':'main').waitFor()
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+600))
  const b=name=>p.getByRole('button',{name,exact:true})
  const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const open=()=>p.locator('footer button').nth(3).click()
  const cart=p.locator('article.cart'),card=id=>cart.locator('[data-special='+id+']')
  await open();await b('Особые').click()
  assert.equal(await cart.locator('[data-special]').count(),3)
  const dims=await cart.evaluate(el=>[el.scrollWidth,el.clientWidth])
  assert(dims[0]<=dims[1]+1)
  await p.screenshot({path:'/tmp/offers-'+width+'.png'})
  await b('Мёд').click()
  assert(await card('flight').locator('.dispatch-special').isDisabled())
  await card('meadow').locator('.keep').click()
  const snap=await saved()
  assert.equal(snap.version,7);assert.equal(snap.farm.special.pinned,'meadow')
  await b('Выпечка').click()
  assert.match(await card('tea').innerText(),/Товары в резерве/)
  await cart.locator('.pinned-link').click()
  await card('meadow').locator('.keep').click()
  await b('Выпечка').click()
  await card('tea').locator('.keep').click()
  await p.clock.runFor(1200)
  assert((await saved()).farm.tick>snap.farm.tick)
  if(width===390)await p.screenshot({path:'/tmp/offers-pin.png'})
  await b('Закрыть').click();await open()
  assert.equal(await cart.locator('[data-special]').first().getAttribute('data-special'),'tea')
  await b('Продажа').click()
  await cart.locator('button.auto').click()
  assert.equal(await cart.locator('.reserve-warning').count(),0)
  await b('Особые').click()
  const atDock=await saved()
  await card('tea').locator('.dispatch-special').click()
  const sent=await saved()
  assert.equal(sent.farm.special.shipping.id,'tea')
  assert.equal(sent.farm.special.pinned,null)
  assert.equal(sent.farm.cargo.honeyCake,1);assert.equal(sent.farm.stock.meadowHoney,0)
  assert.equal(sent.farm.revenue,atDock.farm.revenue)
  assert.equal(sent.farm.money,atDock.farm.money+sent.farm.milestones.slice(atDock.farm.milestones.length).reduce((n,m)=>n+m.coins,0))
  await b('Пауза').click();await p.reload();await b('Продолжить').waitFor()
  assert.deepEqual((await saved()).farm.special,sent.farm.special)
  await b('Продолжить').click();await open()
  assert.match(await card('tea').innerText(),/В пути/)
  await p.clock.runFor(sent.farm.trip*100+1100)
  const paid=await saved()
  assert.equal(paid.farm.special.done.tea,1);assert.equal(paid.farm.special.shipping,null)
  assert.equal(paid.farm.revenue,sent.farm.revenue+sent.farm.payment)
  assert.equal(paid.farm.sold.honeyCake,1)
  assert.equal(await cart.locator('.special-transit').count(),0)
  assert.deepEqual(errors,[])
  console.log('Specials: pin, reserve, sale, reload, return',width,height,graphics,'OK')
  await ctx.close()
 }
}finally{await browser.close();server.close()}
