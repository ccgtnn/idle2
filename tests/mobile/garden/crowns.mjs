import {withSky} from './sky-migration.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v130.json',import.meta.url)))
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const width of [320,1240,390]){
 const p=await b.newPage({viewport:{width,height:width===320?568:width===1240?980:840},hasTouch:width<600})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.setDefaultTimeout(14000)
 const begin=old.clock
 await p.clock.install({time:new Date(begin-10000)})
 await p.clock.pauseAt(new Date(begin))
 await p.goto(url)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('idle2.fellaria.alchemy.v1')))
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const snap=async name=>{
  await p.waitForTimeout(200)
  await p.screenshot({path:'/tmp/crowns15-'+width+'-'+name+'.jpg',quality:85,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.studio,.compare,.care,.blend,.paths,.sprout,.book,.trial,.journey,.choices,.net,.flock,.baits,.field,.reward,.marks')].every(e=>e.scrollWidth<=e.clientWidth+1)
   &&[...document.images].every(el=>el.complete&&el.naturalWidth)))
 }
 async function load(value){
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))})
  await p.getByRole('dialog').waitFor({state:'hidden'})
 }
 const full=structuredClone(old)
 full.version=14
 full.watered=45
 full.brews.fill(40)
 for(const [i,active] of [[4,1],[6,2],[7,3]]){
  if(i===7){full.beds[7].id=17;full.known[17]=true}
  full.beds[i].care={active,xp:[30,30,30],rate:0,wing:-1,used:[3,3,0,0,3,0,0,0,0,0,0]}
 }
 await load(full)
 assert.deepEqual(await read(),{...full,...withSky(full)})
 await p.clock.fastForward(2500)
 const before=await read()
 const outfits=()=>p.locator('.organism[data-crown]').evaluateAll(xs=>xs.map(x=>x.dataset.crown))
 assert.deepEqual(await outfits(),['1','2','3'])
 await click('Живой полив')
 await click('Примерка обликов')
 for(const [k,name] of ['Урожай','Приманка','Импульс'].entries()){
  await click('Примерить · '+name)
  assert.equal(await p.locator('.compare figure:last-child img').getAttribute('data-crown'),String(k+1))
  if(k===1)await snap('compare')
 }
 assert.deepEqual(await read(),before)
 await click('Примерка обликов')
 await click('Импульс')
 await click('Включить бесплатно · Импульс')
 assert.deepEqual(await outfits(),['3','2','3'])
 assert.deepEqual((await read()).journey,old.journey)
 await p.reload()
 assert.deepEqual(await outfits(),['3','2','3'])
 await click('Любоваться садом')
 await snap('clean')
 assert.deepEqual(errors,[])
 console.log(width,'preview, free switch, expedition snapshot, reload, garden OK')
 await p.close()
 }
}finally{await b.close()}
