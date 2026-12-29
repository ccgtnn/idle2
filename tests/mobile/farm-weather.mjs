import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Farm.html').href
const key='idle2.fellaria.farm',setting='idle2.fellaria.effects.v1'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height,kind,reducedMotion] of [
  [320,568,'rain','no-preference'],[390,844,'rain','no-preference'],
  [390,844,'wind','no-preference'],[390,844,'sun','no-preference'],
  [390,844,'fair','no-preference'],[390,844,'gold','no-preference'],
  [390,844,'rain','reduce']
 ]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion})
  const game=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8'))
  const s=game.farm
  game.prefs={muted:true,wheat:false,paused:false}
  s.season.active=kind;s.season.until=s.tick+10000;s.season.next=s.tick+10070
  s.season.bonus=kind==='gold'?{x:50,y:60}:null
  // Keep the same busy pasture in all cases, without unrelated automated planting.
  s.autoSow=false;s.irrigation=false
  for(let i=0;s.grass.length+s.wheat.length<22;i++)s.grass.push({id:++s.id,x:36+(i%5)*7,y:40+Math.floor(i/5)*7})
  await ctx.addInitScript(({game,key})=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(game))
   // Observe actual Web Audio lifecycle, not merely a zero volume setting.
   window.audioCounts={start:0,stop:0}
   window.weatherPaints=0
   const clear=CanvasRenderingContext2D.prototype.clearRect
   CanvasRenderingContext2D.prototype.clearRect=function(...args){
    if(this.canvas.classList.contains('weather-canvas'))window.weatherPaints++
    return clear.apply(this,args)
   }
   const create=AudioContext.prototype.createBufferSource
   AudioContext.prototype.createBufferSource=function(){
    const node=create.call(this),start=node.start.bind(node),stop=node.stop.bind(node)
    node.start=(...args)=>{window.audioCounts.start++;return start(...args)}
    node.stop=(...args)=>{window.audioCounts.stop++;return stop(...args)}
    return node
   }
  },{game,key})
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  if(kind==='gold')await page.clock.install()
  await page.goto(url)
  const button=name=>page.getByRole('button',{name,exact:true})
  const forecast=page.locator('.forecast.'+kind)
  const tick=()=>page.locator('.clock b').innerText()
  const counts=()=>page.evaluate(()=>window.audioCounts)
  await forecast.waitFor()
  const canvas=page.locator('.weather-canvas')
  const paints=()=>page.evaluate(()=>window.weatherPaints)
  assert.equal(await canvas.count(),kind==='fair'?0:1)
  assert.equal(await page.locator('.rain-sheet,.sky,.season-fall').count(),0)
  if(kind!=='fair'&&reducedMotion==='no-preference'){
   await page.waitForFunction(()=>window.weatherPaints>1)
   const dimensions=await canvas.evaluate(n=>({width:n.width,height:n.height,css:n.clientWidth*n.clientHeight,pointer:getComputedStyle(n).pointerEvents}))
   assert(dimensions.width*dimensions.height<=200000)
   assert(dimensions.width*dimensions.height<=dimensions.css)
   assert.equal(dimensions.pointer,'none')
   // Ensure the layer actually draws visible, non-transparent particles.
   const visible=await canvas.evaluate(n=>n.getContext('2d').getImageData(0,0,n.width,n.height).data.some((v,i)=>i%4===3&&v>0))
   assert(visible)
  }
  assert((await page.locator('.sprout.sway').count())<=6)
  if(reducedMotion==='reduce'){
   assert.equal(await canvas.isVisible(),false)
   await page.waitForTimeout(150)
   assert.equal(await paints(),0)
  }
  if(kind==='rain'&&reducedMotion==='no-preference'){
   assert(await canvas.isVisible())
   if(width===390){
    // Simulate the Page Visibility notification; visual frames must stop without changing game rules.
    await page.evaluate(()=>{
     Object.defineProperty(document,'hidden',{configurable:true,value:true})
     document.dispatchEvent(new Event('visibilitychange'))
    })
    const hidden=await paints()
    await page.waitForTimeout(200)
    assert.equal(await paints(),hidden)
    await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
    await page.waitForFunction(previous=>window.weatherPaints>previous,hidden)
   }
   await button('Календарь сезонов').click()
   assert.equal(await page.locator('.shade').evaluate(n=>getComputedStyle(n).backdropFilter),'none')
   const live=await tick(),painted=await paints()
   await page.waitForTimeout(1250)
   assert.notEqual(await tick(),live)
   assert(await paints()>painted)
   assert(await paints()-painted<36) // bounded rate; open windows must not freeze weather
   await button('Закрыть').click()
   await button('Пауза').click()
   const halted=await tick()
   const frozen=await paints()
   await page.waitForTimeout(1250)
   assert.equal(await tick(),halted)
   assert.equal(await paints(),frozen)
   await button('Графика · Canvas').click()
   assert.equal(await canvas.count(),0)
   assert.equal(await page.locator('.rain-sheet').count(),1)
   assert.equal(await page.locator('.rain-sheet').evaluate(n=>getComputedStyle(n).animationPlayState),'paused')
   await button('Продолжить').click()
   const cssTick=await tick(),cssPaints=await paints()
   await page.waitForTimeout(1100)
   assert.notEqual(await tick(),cssTick)
   assert.equal(await paints(),cssPaints)
   await button('Пауза').click()
   await button('Графика · CSS').click()
   assert.equal(await page.locator('.shade').evaluate(n=>getComputedStyle(n).backdropFilter),'none')
   await button('Продолжить').click()
   assert(await page.locator('main').evaluate(n=>n.classList.contains('low-effects')))
   assert.equal(await canvas.count(),0)
   assert(await forecast.isVisible())
   const running=await tick(),lowPaints=await paints()
   await page.waitForTimeout(1250)
   assert.notEqual(await tick(),running)
   assert.equal(await paints(),lowPaints)
   assert.equal(await page.evaluate(setting=>localStorage.getItem(setting),setting),'low')
   await page.reload()
   await forecast.waitFor()
   await page.locator('main.low-effects').waitFor()
   assert.equal(await canvas.count(),0)
   assert.equal(await page.evaluate(setting=>localStorage.getItem(setting),setting),'low')
   if(width===390){
    // Muted: no weather source, including on page load. Resume exactly one; pause stops it.
    assert.deepEqual(await counts(),{start:0,stop:0})
    await button('Пауза').click()
    await button('Графика · экономная').click()
    await button('Звук · выключен').click()
    assert.deepEqual(await counts(),{start:0,stop:0})
    await button('Продолжить').click()
    await page.waitForFunction(()=>window.audioCounts.start===1)
    await page.waitForFunction(()=>window.weatherPaints>1)
    await page.setViewportSize({width:360,height:780})
    await page.waitForFunction(()=>{const n=document.querySelector('.weather-canvas');return n&&n.clientWidth===360&&n.width>0&&n.width*n.height<=200000})
    await button('Пауза').click()
    await page.waitForFunction(()=>window.audioCounts.stop===1)
    await button('Продолжить').click()
    await page.waitForFunction(()=>window.audioCounts.start===2)
    await button('Пауза').click()
    await page.waitForFunction(()=>window.audioCounts.stop===2)
    await button('Звук · включён').click()
    await button('Продолжить').click()
    assert.deepEqual(await counts(),{start:2,stop:2})
   }
  }
  if(kind==='gold'){
   // Isolate the reward from concurrent production/quest completions.
   await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+250))
   const before=Number((await page.locator('main>header span').first().getAttribute('title')).split(' ')[0])
   await button('Золотое яйцо').click()
   await forecast.waitFor({state:'detached'})
   assert.equal(await canvas.count(),0)
   const stopped=await paints()
   assert.equal(Number((await page.locator('main>header span').first().getAttribute('title')).split(' ')[0]),before+15)
   await page.clock.runFor(180)
   assert.equal(await paints(),stopped)
  }
  assert.deepEqual(errors,[])
  await ctx.close()
  console.log('Weather UI',width,height,kind,reducedMotion,'OK')
 }
}finally{await browser.close()}
