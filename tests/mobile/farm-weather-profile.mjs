// Optional A/B test: CHROME=/path/to/chrome node tests/mobile/farm-weather-profile.mjs old.html new.html
// Compare the same save, viewport and weather. Measurements are local, not hardware guarantees.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [oldPath,newPath]=process.argv.slice(2)
assert(oldPath&&newPath,'Provide the baseline and candidate standalone HTML files')
const paths=[oldPath,newPath].map(p=>pathToFileURL(resolve(p)).href)
const cases=[[null,false],['rain',false],['wind',false],['sun',false],['rain',true]].filter(([kind])=>!process.env.CASES||process.env.CASES.split(',').includes(kind??'clear'))
const modes=[process.env.BASELINE_MODE??'',process.env.CANDIDATE_MODE??'canvas']
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
const sample=Number(process.env.SAMPLE_MS??1600),rounds=Number(process.env.ROUNDS??2)
try{
 for(let round=0;round<rounds;round++)for(const [kind,panel] of cases){
  // Counterbalance order to reduce bias from browser warmup and shared CPU load.
  for(const variant of round%2?[1,0]:[0,1]){
   const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true})
   try{
    const game=JSON.parse(readFileSync('tests/fixtures/farm-v0327.json','utf8')),s=game.farm
    game.prefs={muted:true,wheat:false,paused:false}
    s.season.active=kind;s.season.until=s.tick+10000;s.season.next=s.tick+10070;s.season.bonus=null
    s.autoSow=false;s.irrigation=false
    for(let i=0;s.grass.length+s.wheat.length<22;i++)s.grass.push({id:++s.id,x:36+(i%5)*7,y:40+Math.floor(i/5)*7})
    if(process.env.BUSY==='1'){
     for(let i=s.animals.length;i<7;i++)s.animals.push({id:++s.serial,cow:i%2===0,x:29+(i%4)*14,y:45+Math.floor(i/4)*16,dir:1,frame:i%2===0?16:4,mood:'look',satiety:0,hunger:0,rest:0})
     for(let i=0;i<8;i++)s.drops.push({id:++s.id,item:['egg','milk','wheat','twins'][i%4],x:35+(i%4)*10,y:42+Math.floor(i/4)*21,expires:s.tick+220})
    }
    await ctx.addInitScript(({game,mode})=>{
     if(mode)localStorage.setItem('idle2.fellaria.effects.v1',mode)
     localStorage.setItem('idle2.fellaria.farm',JSON.stringify(game))
     window.weatherPaints=0;window.worldPaints=0;window.frontPaints=0
     const clear=CanvasRenderingContext2D.prototype.clearRect
     CanvasRenderingContext2D.prototype.clearRect=function(...args){
      if(this.canvas.classList.contains('weather-canvas'))window.weatherPaints++
      if(this.canvas.classList.contains('world-ground'))window.worldPaints++
      if(this.canvas.classList.contains('world-front'))window.frontPaints++
      return clear.apply(this,args)
     }
    },{game,mode:modes[variant]})
    const page=await ctx.newPage(),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const cdp=await ctx.newCDPSession(page)
    await cdp.send('Performance.enable')
    await page.goto(paths[variant])
    if((variant===1||modes[variant]==='canvas')&&process.env.EXPECT_WORLD==='1')await page.locator('main.canvas-field').waitFor()
    if(kind)await page.locator('.forecast.'+kind).waitFor()
    if(panel)await page.getByRole('button',{name:'Календарь сезонов'}).click()
    await page.waitForTimeout(Number(process.env.WARMUP_MS??1000))
    const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]))
    const before=await metrics()
    const observed=await page.evaluate(async ms=>{
     const first=await new Promise(requestAnimationFrame),frames=[]
     let last=first
     const painted=window.weatherPaints,world=window.worldPaints,front=window.frontPaints
     const domSprites=document.querySelectorAll('.animal,.pet,.crop,.sprout,.drop>i,.enemy .stride').length
     const domFacades=document.querySelectorAll('.building .facade').length
     const animations=document.getAnimations().filter(a=>a.playState==='running').length
     await new Promise(resolve=>{
      const frame=t=>{frames.push(t-last);last=t;if(t-first>=ms)resolve();else requestAnimationFrame(frame)}
      requestAnimationFrame(frame)
     })
     const elapsed=last-first
     const over34=frames.filter(v=>v>34).length
     frames.sort((a,b)=>a-b)
     return {elapsed,frames:frames.length,fps:Math.round(frames.length*1000/elapsed*10)/10,p95:Math.round(frames[Math.ceil(frames.length*.95)-1]*10)/10,over34,animations,canvasFrames:window.weatherPaints-painted,worldFrames:window.worldPaints-world,frontFrames:window.frontPaints-front,domSprites,domFacades}
    },sample)
    const after=await metrics(),delta=k=>Math.round((after[k]-before[k])*1000)
    if(process.env.EXPECT_WORLD==='1'&&modes[variant]==='canvas')assert(observed.worldFrames>0,'Canvas field is not drawing')
    if(kind==='rain'&&modes[variant]==='canvas')assert(observed.canvasFrames>0,'Rain layer is not drawing')
    assert.deepEqual(errors,[])
    console.log(JSON.stringify({round:round+1,variant:variant?'candidate':'baseline',kind:kind??'clear',panel,...observed,taskMs:delta('TaskDuration'),scriptMs:delta('ScriptDuration'),styleMs:delta('RecalcStyleDuration'),layoutMs:delta('LayoutDuration')}))
    if(process.env.SCREENSHOT_DIR&&round===0&&variant===1&&kind==='rain'&&!panel)await page.screenshot({path:resolve(process.env.SCREENSHOT_DIR,'farm-canvas-rain.png')})
   }finally{await ctx.close()}
  }
 }
}finally{await browser.close()}
