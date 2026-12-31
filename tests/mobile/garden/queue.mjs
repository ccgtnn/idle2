import {upgraded} from "./migrate.mjs"
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v050.json',import.meta.url)))
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const width of [390,320,1240]){
 const p=await b.newPage({viewport:{width,height:width===320?568:844},hasTouch:width<600})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.setDefaultTimeout(6500)
 await p.clock.install({time:new Date(old.clock-10000)})
 await p.clock.pauseAt(new Date(old.clock))
 await p.goto(url)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('idle2.fellaria.alchemy.v1')))
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const snap=async name=>{
  await p.waitForTimeout(220)
  await p.screenshot({path:'/tmp/queue-'+width+'-'+name+'.jpg',quality:90,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.book,.rack,.waiting')].every(e=>e.scrollWidth<=e.clientWidth+1)
   &&[...document.images].every(el=>el.complete&&el.naturalWidth)))
 }
 await click('Меню')
 await p.locator('input[type=file]').setInputFiles({name:'garden.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))})
 await p.getByRole('dialog').waitFor({state:'hidden'})
 assert.deepEqual(await read(),upgraded({...old,queue:[]}))
 await click('Собрать всё')
 await click('Алхимия')
 await click('Стеклянный иней')
 await click('В очередь · 24 с')
 await click('Медовый настой')
 await click('Серия ×3 · Медовка')
 await snap('full')
 await click('Очередь варки')
 await click('Раньше · 3')
 assert.deepEqual((await read()).queue.map(x=>x.id),[0,1,0,0])
 await snap('orders')
 await click('Отменить · 3')
 assert.equal((await read()).wings[1],old.wings[1])
 await click('Очередь варки')
 await click('Стеклянный иней')
 await click('В очередь · 24 с')
 const before=await read()
 assert.deepEqual(before.queue.map(x=>x.id),[0,0,0,1])
 await p.goto('about:blank')
 await p.clock.fastForward(90000)
 await p.goto(url)
 await p.getByRole('button',{name:'Алхимия'}).waitFor()
 const after=await read()
 assert.equal(after.job,null)
 assert.equal(after.bottles[0],3)
 assert.equal(after.bottles[5],2)
 assert.deepEqual(after.materials,before.materials)
 assert.deepEqual(after.queue,[])
 await p.reload()
 assert.deepEqual((await read()).bottles,after.bottles)
 assert.deepEqual(errors,[])
 console.log(width,'migration, batch, reorder, refund, offline, reload OK')
 await p.close()
 }
}finally{await b.close()}
