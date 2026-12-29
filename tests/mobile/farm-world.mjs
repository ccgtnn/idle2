import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Farm.html').href
const key='idle2.fellaria.farm'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height] of [[320,568],[390,844],[1200,800]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true})
  await ctx.addInitScript(()=>{
   localStorage.setItem('idle2.fellaria.effects.v1','canvas')
   // Observe the actual draw calls, not debug counters added to production.
   window.worldDraw={ground:[],front:[],frames:0}
   const clear=CanvasRenderingContext2D.prototype.clearRect,draw=CanvasRenderingContext2D.prototype.drawImage
   CanvasRenderingContext2D.prototype.clearRect=function(...args){
    if(this.canvas.classList.contains('world-ground')){window.worldDraw.ground=[];window.worldDraw.frames++}
    if(this.canvas.classList.contains('world-front'))window.worldDraw.front=[]
    return clear.apply(this,args)
   }
   CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
    const list=this.canvas.classList.contains('world-ground')?window.worldDraw.ground:this.canvas.classList.contains('world-front')?window.worldDraw.front:null
    if(list)list.push({w:img.naturalWidth,h:img.naturalHeight,args})
    return draw.call(this,img,...args)
   }
  })
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await page.goto(url)
  await page.locator('main.canvas-field').waitFor()
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+500))
  const button=name=>page.getByRole('button',{name,exact:true})
  const data=()=>page.evaluate(()=>window.worldDraw)
  const ground=page.locator('.world-ground'),front=page.locator('.world-front')
  assert.equal(await page.locator('.animal,.pet,.sprout,.crop').count(),0)
  assert.equal(await ground.evaluate(n=>getComputedStyle(n).pointerEvents),'none')
  for(const c of [ground,front])assert(await c.evaluate(n=>n.width*n.height<=420000&&n.getContext('2d').getImageData(0,0,n.width,n.height).data.some((v,i)=>i%4===3&&v>0)))
  const grass=()=>data().then(d=>d.ground.filter(v=>v.w===800&&v.h===400&&v.args[0]===600&&v.args[1]===200).length)
  const initial=await grass()
  const water=async()=>Number((await page.locator('.site-well small').innerText()).split('/')[0])
  const before=await water(),box=await page.locator('main').boundingBox()
  const tap=async(x,y)=>page.mouse.click(box.x+box.width*x/100,box.y+box.height*y/100)
  await tap(50,50);await page.clock.runFor(140)
  assert.equal(await water(),before-1)
  assert.match(await page.locator('#hint').innerText(),/Трава посажена/)
  assert((await grass())>=initial) // some existing grass can be eaten during this step
  await button('Полив').click();await tap(60,65);await page.clock.runFor(120)
  assert.equal(await water(),before-2)
  assert((await data()).ground.some(v=>v.w===672&&v.args[0]===0&&v.args[1]===448))
  await button('Яйца').click();await page.clock.runFor(120)
  assert.equal(await page.locator('[data-drop="1"]').count(),0)
  await button('Календарь сезонов').click()
  const frames=(await data()).frames
  await page.clock.runFor(550)
  assert((await data()).frames>frames)
  await button('Закрыть').click();await button('Пауза').click()
  const stopped=(await data()).frames
  await page.clock.runFor(600)
  assert.equal((await data()).frames,stopped)
  await button('Графика · Canvas').click()
  assert.equal(await page.locator('.world-canvas').count(),0)
  assert.equal(await page.locator('.animal').count(),2)
  assert.equal(await page.locator('.crop').count(),1)
  await button('Графика · CSS').click()
  await button('Графика · экономная').click()
  await page.locator('main.canvas-field').waitFor()
  await button('Продолжить').click()
  await page.clock.runFor(250)
  assert.equal(await page.locator('.animal,.sprout,.crop').count(),0)
  await button('Пауза').click()
  assert.equal((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)).farm.stock.egg,1)
  assert.deepEqual(errors,[])
  console.log('Canvas field + interactions',width,height,'OK')
  await ctx.close()
 }
 // A real saved party with pets, a hostile animal and a rare product.
 for(const kind of ['fox','bear']){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true})
  const game=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8')),s=game.farm
  game.prefs={muted:true,wheat:false,paused:false}
  s.autoSow=false;s.irrigation=false;s.armed=false;s.cage=null
  s.season.active='rain';s.season.until=s.tick+500;s.season.next=s.tick+600
  s.enemy={kind,hp:kind==='fox'?2:4,end:s.tick+90,icon:kind==='fox'?11:12,blockedX:78}
  s.pets.cat.rest=12
  for(const [i,item] of ['egg','twins','milk','nectar','amber'].entries())s.drops.push({id:++s.id,item,x:34+i*8,y:38,expires:s.tick+220})
  await ctx.addInitScript(({game,key})=>{localStorage.setItem(key,JSON.stringify(game));localStorage.setItem('idle2.fellaria.effects.v1','canvas')},{game,key})
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  // Freeze the game clock before loading atlases: asset decoding must not consume
  // the fixture's pet cooldown or collect its test drops on slower machines.
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+250))
  await page.goto(url);await page.locator('main.canvas-field').waitFor()
  // Vue attaches event invokers at mount time; advance past that timestamp.
  await page.clock.runFor(30)
  const button=name=>page.getByRole('button',{name,exact:true})
  const boxes=await page.locator('[data-drop]').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}}))
  assert.equal(boxes.length,5)
  await page.mouse.move(boxes[0].x,boxes[0].y);await page.mouse.down()
  await page.mouse.move(boxes.at(-1).x,boxes.at(-1).y,{steps:2});await page.mouse.up()
  assert.equal(await page.locator('[data-drop]').count(),0)
  for(let i=0;i<(kind==='fox'?2:4);i++)await button('Поймать зверя').click()
  await button('Забрать клетку').waitFor();await button('Забрать клетку').click()
  assert.equal(await button('Забрать клетку').count(),0)
  await page.clock.runFor(120);await button('Пауза').click()
  const saved=(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)).farm
  assert.equal(saved.stock[kind],1);assert.equal(saved.stock.twins,1);assert.equal(saved.stock.nectar,1);assert.equal(saved.stock.amber,1);assert.equal(saved.enemy,null)
  assert.deepEqual(errors,[])
  console.log('Canvas predator, rare products, sweep and pets',kind,'OK')
  await ctx.close()
 }
 // If Canvas creation fails, there must still be visible CSS sprites and accessible controls.
 const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'})
 await ctx.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext;window.worldUnavailable=0
  HTMLCanvasElement.prototype.getContext=function(...args){if(this.classList.contains('world-canvas')){window.worldUnavailable++;return null}return get.apply(this,args)}
 })
 const page=await ctx.newPage()
 await page.goto(url);await page.locator('.animal').first().waitFor()
 await page.waitForFunction(()=>window.worldUnavailable>0)
 assert.equal(await page.locator('main.canvas-field').count(),0)
 assert.equal(await page.locator('.animal').count(),2)
 assert.equal(await page.locator('.drop>i').count(),1)
 assert.equal(await page.locator('.building .facade').count(),6)
 await ctx.close()
 console.log('Canvas unavailable: CSS fallback OK')
}finally{await browser.close()}
