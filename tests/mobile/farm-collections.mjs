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
 for(const [width,height,graphics] of [[320,568,'css'],[390,844,'canvas'],[1200,800,'canvas']]){
  const c=await browser.newContext({viewport:{width,height},hasTouch:true})
  const old=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8')),f=old.farm
  // v2 near-unlock fixture. The full real starting-farm path is covered in the
  // unit scenario; this fixture isolates UI and migration from long play.
  old.version=2;old.prefs={muted:true,wheat:false,paused:false}
  f.gathered={egg:20,twins:1,milk:12,nectar:2};f.pets={};f.masteries.store='a'
  f.autoSow=f.irrigation=f.ovenAuto=f.millAuto=f.dairyAuto=false
  f.stock={};f.drops=[{id:++f.id,x:48,y:71,item:'twins',expires:f.tick+220}]
  f.enemy=null;f.cage=null;f.armed=false;f.trip=0;f.payment=0;f.cargo={};f.delivery=null;f.guild.active=null;f.guild.auto=false
  await c.addInitScript(({key,old,graphics})=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(old))
   localStorage.setItem('idle2.fellaria.effects.v1',graphics)
  },{key,old,graphics})
  const p=await c.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install()
  await p.goto(url)
  await p.locator(graphics==='canvas'?'main.canvas-field':'main').waitFor()
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+500))
  const b=name=>p.getByRole('button',{name,exact:true})
  const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const shop=p.locator('article.shop')
  const openShop=()=>p.locator('footer button').nth(1).click()
  const cards=shop.locator('[data-breed]')
  await openShop();await b('Коллекции').click()
  assert.equal(await shop.locator('[data-collection]').count(),6)
  await shop.locator('[data-collection=poultry]').click()
  assert.match(await shop.locator('.collection-goal').nth(1).innerText(),/1\/2/)
  const tick=(await saved()).farm.tick
  await p.clock.runFor(1200)
  assert((await saved()).farm.tick>tick)
  assert.equal((await saved()).version,7)
  if(width===390)await p.screenshot({path:'/tmp/fellaria-collections-detail.png'})
  await b('Закрыть').click()
  await b('Двойное яйцо').click()
  await p.clock.runFor(1100)
  assert.equal((await saved()).farm.gathered.twins,2)
  await openShop()
  const hen=shop.locator('[data-breed=sapphire]')
  assert.match(await hen.innerText(),/Купить · 150 мон./)
  if(width===390){await hen.scrollIntoViewIfNeeded();await p.screenshot({path:'/tmp/fellaria-breeds-shop.png'})}
  const cash=(await saved()).farm.money
  await hen.getByRole('button',{name:'Купить · 150 мон.'}).click()
  const bought=await saved()
  assert.equal(bought.farm.money,cash-150)
  assert.equal(bought.farm.animals.find(a=>a.breed==='sapphire').cow,false)
  await openShop()
  assert.match(await hen.innerText(),/Уже на ферме/)
  await shop.locator('[data-breed=lunar]').getByRole('button',{name:'Купить · 220 мон.'}).click()
  const both=await saved()
  assert.equal(both.farm.animals.find(a=>a.breed==='lunar').cow,true)
  await openShop();await b('Коллекции').click()
  assert.equal(await shop.locator('[data-collection].complete').count(),2)
  if(width===390)await p.screenshot({path:'/tmp/fellaria-collections-book.png'})
  await b('Закрыть').click()
  // Snapshot one step before the final product of both meals to test the actual
  // rendered drops, collect command and sale (not a direct stock mutation).
  await b('Пауза').click()
  const near=await saved(),s=near.farm
  s.grass=[];s.wheat=[];s.drops=[];s.stock={};s.jobs={};s.waiting={}
  s.trip=0;s.payment=0;s.cargo={};s.delivery=null
  for(const a of s.animals){
   delete a.food;a.satiety=a.breed?1:0
   if(a.breed){a.x=a.cow?60:46;a.y=a.cow?62:46}
  }
  await p.locator('details.save-panel summary').click()
  await p.locator('input[type=file]').setInputFiles({name:'near.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(near))})
  await b('Подтвердить загрузку').click()
  assert.equal((await saved()).farm.animals.find(a=>a.breed==='sapphire').satiety,1)
  await b('Продолжить').click()
  await p.clock.runFor(200)
  await b('Сапфировое яйцо').waitFor()
  await b('Лунное молоко').waitFor()
  if(graphics==='css')assert.equal(await p.locator('.animal .breed-mark').count(),2)
  if(width===390)await p.screenshot({path:'/tmp/fellaria-rare-field.png'})
  await b('Сапфировое яйцо').click();await b('Лунное молоко').click()
  await p.clock.runFor(1100)
  const gathered=await saved()
  assert.equal(gathered.farm.gathered.sapphireEgg,1)
  assert.equal(gathered.farm.gathered.lunarMilk,1)
  await b('Рынок').click()
  const market=p.locator('article.cart')
  assert.match(await market.innerText(),/Сапфировое яйцо/)
  assert.match(await market.innerText(),/Лунное молоко/)
  await market.getByRole('button',{name:/^Макс\./}).click()
  await market.getByRole('button',{name:/^Отправить 2 \/ /}).click()
  await p.clock.runFor(1000)
  const traveling=await saved();assert.equal(traveling.farm.cargo.sapphireEgg,1);assert.equal(traveling.farm.cargo.lunarMilk,1)
  await p.clock.runFor(traveling.farm.trip*100+1100)
  assert.equal((await saved()).farm.sold.sapphireEgg,1)
  assert.equal((await saved()).farm.sold.lunarMilk,1)
  await b('Пауза').click()
  await p.reload();await b('Продолжить').waitFor()
  assert.equal((await saved()).farm.animals.filter(a=>a.breed).length,2)
  assert.deepEqual(errors,[])
  console.log('Collection unlock, rare animals, special drops, sale, migration and reload',width,height,graphics,'OK')
  await c.close()
 }
}finally{await browser.close();if(server)server.close()}
