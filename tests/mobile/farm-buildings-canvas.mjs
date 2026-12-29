// Compare live field artwork against the CSS fallback, then exercise jobs and the cart.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Farm.html').href
const key='idle2.fellaria.farm'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
const fixture=()=>JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8'))
try{
 for(const [width,height] of [[320,568],[390,844],[1200,800]])for(const upgraded of [false,true]){
  const c=await browser.newContext({viewport:{width,height},hasTouch:true})
  const game=upgraded?fixture():null
  if(game){game.farm.trip=0;game.prefs={muted:true,wheat:false,paused:true}}
  await c.addInitScript(({key,game})=>{
   localStorage.setItem('idle2.fellaria.effects.v1','css')
   if(game)localStorage.setItem(key,JSON.stringify(game))
   window.buildingPaint={sprites:[],frames:0}
   const clear=CanvasRenderingContext2D.prototype.clearRect,draw=CanvasRenderingContext2D.prototype.drawImage
   CanvasRenderingContext2D.prototype.clearRect=function(...args){
    if(this.canvas.classList.contains('world-ground')){window.buildingPaint.sprites=[];window.buildingPaint.frames++}
    return clear.apply(this,args)
   }
   CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
    if(this.canvas.classList.contains('world-ground')&&args.length===8){
     const m=this.getTransform(),r=this.canvas.getBoundingClientRect()
     window.buildingPaint.sprites.push({w:img.naturalWidth,h:img.naturalHeight,args,angle:Math.atan2(m.b,m.a),x:(m.a*args[4]+m.c*args[5]+m.e)*r.width/this.canvas.width,y:(m.b*args[4]+m.d*args[5]+m.f)*r.height/this.canvas.height,size:args[6]})
    }
    return draw.call(this,img,...args)
   }
  },{key,game})
  const p=await c.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install()
  await p.goto(url)
  const b=name=>p.getByRole('button',{name,exact:true})
  if(!await p.locator('main.paused').count())await b('Пауза').click()
  const css=await p.locator('.building .facade').evaluateAll(ns=>{
   const m=document.querySelector('main').getBoundingClientRect()
   return ns.map(n=>{
    const r=n.getBoundingClientRect(),i=n.querySelector('i'),pos=getComputedStyle(i).backgroundPosition.split(' ').map(parseFloat)
    return {x:r.x-m.x,y:r.y-m.y,size:r.width,pos,tier:i.classList.contains('tierArt')}
   })
  })
  assert.equal(css.length,6)
  const hit=()=>p.locator('.building').evaluateAll(ns=>ns.map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}))
  const before=await hit()
  await b('Графика · CSS').click();await b('Графика · экономная').click()
  await p.locator('main.canvas-field').waitFor()
  assert.equal(await p.locator('.building .facade,.building .rotor,.building .steam,.building .wagon').count(),0)
  assert.deepEqual(await hit(),before)
  const sprites=await p.evaluate(()=>window.buildingPaint.sprites)
  for(const v of css){
   const match=sprites.find(s=>Math.abs(s.x-v.x)<1&&Math.abs(s.y-v.y)<1&&Math.abs(s.size-v.size)<1&&Math.abs(s.angle)<.001)
   assert(match,JSON.stringify({viewport:[width,height],upgraded,v,sprites:sprites.map(s=>[s.x,s.y,s.size])}))
   if(v.tier){
    const [sx,sy,sw,sh]=match.args
    assert.equal(sw,match.w/3);assert.equal(sh,match.h/4)
    assert(Math.abs(sx/(match.w-sw)*100-v.pos[0])<.1)
    assert(Math.abs(sy/(match.h-sh)*100-v.pos[1])<.1)
   }
  }
  // Preview models remain actual DOM artwork, even in Canvas mode.
  await b('Развитие').click()
  assert.equal(await p.locator('.road .model .facade').count(),18)
  await b('Закрыть').click()
  await b('Колодец').click()
  const frames=await p.evaluate(()=>window.buildingPaint.frames)
  await p.clock.runFor(500)
  assert(await p.evaluate(()=>window.buildingPaint.frames)>frames)
  assert.equal(await p.locator('main.paused').count(),0)
  await b('Закрыть').click()
  await b('Пауза').click()
  const stopped=await p.evaluate(()=>window.buildingPaint.frames)
  await p.clock.runFor(500)
  assert.equal(await p.evaluate(()=>window.buildingPaint.frames),stopped)
  assert.deepEqual(errors,[])
  console.log('Canvas facade geometry, hit areas, preview, live panel and pause',width,height,upgraded?'tier 2':'tier 0','OK')
  await c.close()
 }
}finally{await browser.close()}
