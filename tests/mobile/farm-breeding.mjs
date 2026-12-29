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
 for(const [width,height,hunger] of [[390,844,true],[320,568],[390,844],[1200,800]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true})
  // v3 test snapshot with trained, fed parents and exactly one open place.
  const game=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8')),f=game.farm
  game.version=3;game.prefs={muted:true,wheat:false,paused:false}
  f.autoSow=f.irrigation=f.ovenAuto=f.millAuto=f.dairyAuto=false
  f.pets={};f.enemy=null;f.cage=null;f.armed=false
  f.animals[0].trait='fast';f.animals[1].trait='efficient'
  while(f.animals.length<6){
   const id=++f.serial
   f.animals.push({id,cow:id%2===0,x:30+(id%3)*18,y:42+Math.floor(id/3)*9,dir:1,frame:id%2===0?16:4,mood:'look',satiety:0,hunger:0,rest:0})
  }
  for(const a of f.animals){
   delete a.food;delete a.goal;a.mood='rest';a.hunger=0;a.satiety=a.trait==='fast'?100:a.trait==='efficient'?180:a.cow?200:120
  }
  if(hunger){f.grass=[];f.animals[0].satiety=25;f.animals[1].satiety=45}
  await context.addInitScript(({key,game})=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(game))
   localStorage.setItem('idle2.fellaria.effects.v1','canvas')
  },{key,game})
  const p=await context.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  // Freeze before navigation. Loading sprites must not consume the parents' hunger window.
  await p.clock.install()
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+1000))
  await p.goto(url);await p.locator('main.canvas-field').waitFor()
  await p.clock.runFor(500)
  const b=name=>p.getByRole('button',{name,exact:true})
  const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const shop=p.locator('article.shop'),nursery=shop.locator('.nursery'),open=()=>p.locator('footer button').nth(1).click()
  await open();await b('Питомник').click()
  await p.getByLabel('Первый родитель',{exact:true}).selectOption('1')
  await p.getByLabel('Второй родитель',{exact:true}).selectOption('2')
  assert.match(await nursery.locator('.nursery-preview').innerText(),/Скороспелая/)
  if(hunger){
   const start=b('Начать · 54 мон.')
   assert.equal(await start.isEnabled(),true)
   await p.clock.runFor(2700)
   assert.equal((await saved()).farm.animals[0].satiety,0)
   assert.equal(await start.isDisabled(),true,'When a parent gets hungry, disable breeding without reopening')
   assert.equal(await nursery.locator('.hungryParent').count(),1)
   await p.clock.runFor(2200)
   assert.equal(await nursery.locator('.hungryParent').count(),2)
   assert.deepEqual(errors,[])
   console.log('Live parent satiety during breeding OK')
   await context.close();continue
  }
  if(width===390)await p.screenshot({path:'/tmp/fellaria-breeding-pair.png'})
  const before=await saved()
  await b('Начать · 54 мон.').click()
  const started=await saved(),job=started.farm.breeding.job
  assert.equal(started.version,7);assert.equal(started.farm.money,before.farm.money-54)
  assert.deepEqual(job.parents,[1,2])
  assert.equal(await b('Забрать в стадо').isDisabled(),true)
  await b('Покупка').click();assert(await b('Корова · 60').isDisabled())
  await b('Стадо · 6+1/7').click();await shop.locator('[data-animal="1"]').click()
  assert(await shop.getByRole('button',{name:/^Продать ·/}).isDisabled())
  await b('Питомник').click()
  await b('Отмена работы').click();await b('Продолжить').click()
  assert.equal((await saved()).farm.breeding.job.id,job.id)
  const tick=(await saved()).farm.tick
  await p.clock.runFor(1400)
  assert((await saved()).farm.tick>tick)
  if(width===390)await p.screenshot({path:'/tmp/fellaria-breeding-active.png'})
  await b('Закрыть').click();await b('Пауза').click()
  const paused=await saved()
  await p.reload();await b('Продолжить').waitFor()
  assert.equal((await saved()).farm.breeding.job.id,job.id)
  assert.equal((await saved()).farm.tick,paused.farm.tick)
  await b('Продолжить').click();await open()
  assert.match(await nursery.innerText(),/Выращивание потомства/)
  await p.clock.runFor((job.readyAt-paused.farm.tick)*100+300)
  assert(await b('Забрать в стадо').isEnabled())
  await b('Забрать в стадо').click()
  const born=await saved(),child=born.farm.animals.at(-1)
  assert.equal(born.farm.animals.length,7);assert.equal(born.farm.breeding.job,null)
  assert.equal(child.trait,'fast');assert.deepEqual(child.lineage,{parents:[1,2],generation:1,trait:'fast'})
  await b('Стадо · 7/7').click();await shop.locator('[data-animal="'+child.id+'"]').click()
  assert.match(await shop.locator('.herd-profile').innerText(),/Поколение 1/)
  // Focus the order path with fed parents again, at the full seven places.
  await b('Закрыть').click();await b('Пауза').click()
  const near=await saved()
  for(const a of near.farm.animals){delete a.food;delete a.goal;a.mood='rest';a.satiety=a.trait==='fast'?100:a.trait==='efficient'?180:a.cow?200:120;a.hunger=0}
  near.farm.enemy=null;near.farm.cage=null
  await p.locator('details.save-panel summary').click()
  await p.locator('input[type=file]').setInputFiles({name:'fed.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(near))})
  await b('Подтвердить загрузку').click();await b('Продолжить').click()
  await open();await b('Питомник').click();await b('Заказы · 0/4').click()
  assert.equal(await nursery.locator('[data-order]').count(),4)
  if(width===390)await p.screenshot({path:'/tmp/fellaria-breeding-orders.png'})
  await nursery.locator('[data-order=fastHen]').click()
  await p.getByLabel('Первый родитель',{exact:true}).selectOption('1')
  await p.getByLabel('Второй родитель',{exact:true}).selectOption('2')
  await b('Начать · 60 мон.').click()
  const placed=await saved()
  assert.equal(placed.farm.breeding.job.order,'fastHen')
  assert.equal(placed.farm.animals.length,7)
  await p.clock.runFor(24300)
  assert(await b('Передать заказчику').isEnabled())
  if(width===390)await p.screenshot({path:'/tmp/fellaria-breeding-ready.png'})
  const preClaim=await saved()
  await b('Передать заказчику').click()
  const paid=await saved()
  assert.equal(paid.farm.money,preClaim.farm.money+120)
  assert.equal(paid.farm.revenue,preClaim.farm.revenue)
  assert.equal(paid.farm.animals.length,7)
  assert.equal(paid.farm.breeding.receipts.length,1)
  assert(await nursery.locator('[data-order=fastHen]').isDisabled())
  await b('Закрыть').click();await b('Пауза').click()
  await p.reload();await b('Продолжить').waitFor()
  assert.equal((await saved()).farm.breeding.receipts.length,1)
  assert.deepEqual(errors,[])
  console.log('Breeding, selected inheritance, reserved slots, reload, one-time full-herd order',width,height,'OK')
  await context.close()
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
