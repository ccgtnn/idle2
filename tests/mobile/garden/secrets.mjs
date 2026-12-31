import {upgraded} from "./migrate.mjs"
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v060.json',import.meta.url)))
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const width of [390,320,1240]){
 const p=await b.newPage({viewport:{width,height:width===320?568:840},hasTouch:width<600})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.setDefaultTimeout(18000)
 await p.clock.install({time:new Date(old.clock-10000)})
 await p.clock.pauseAt(new Date(old.clock))
 await p.goto(url)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('idle2.fellaria.alchemy.v1')))
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const advance=ms=>p.clock.fastForward(ms)
 const snap=async name=>{
  await p.waitForTimeout(200)
  await p.screenshot({path:'/tmp/secret-'+width+'-'+name+'.jpg',quality:85,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.book,.secrets,.portrait,.info,.seg,.surge')].every(e=>e.scrollWidth<=e.clientWidth+1)
   &&[...document.images].every(el=>el.complete&&el.naturalWidth)))
 }
 async function load(value){
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))})
  await p.getByRole('dialog').waitFor({state:'hidden'})
 }
 await load(old)
 await p.reload()
 assert.deepEqual(await read(),upgraded(old))
 await click('Атлас')
 await click('Тайны')
 assert.equal(await p.locator('.hiddenform').count(),4)
 await snap('locked')
 const state=structuredClone(old)
 state.watered=5
 state.brews.fill(8)
 state.caught.fill(true)
 state.journal={step:3,focus:0,found:[true,true,false,false],active:0}
 state.bottles[0]=state.bottles[15]=1
 state.materials[3]=7
 await load(state)
 await click('Атлас')
 await click('Тайны')
 assert.equal(await p.locator('.hiddenform').count(),0)
 await snap('atlas')
 await p.locator('.portrait').filter({hasText:'Янтарный улей'}).click()
 await click('Жаролёдный лотос · место 5 ›')
 assert.equal(await p.locator('.portrait').count(),2)
 const hive=()=>p.locator('.portrait').filter({hasText:'Янтарный улей'}).click()
 const confirm=p.getByRole('button',{name:'Превратить в «Янтарный улей»'})
 await hive()
 assert(await confirm.isDisabled())
 assert.equal((await read()).materials[3],7)
 state.materials[3]=10
 await load(state)
 await p.reload()
 await hive()
 await snap('payment')
 await confirm.click()
 const after=await read()
 assert.deepEqual(after.beds[4],{...old.beds[4],mutation:3})
 assert.equal(after.materials[3],2)
 assert.equal(after.bottles[0]+after.bottles[15],0)
 await p.reload()
 await click('Янтарный улей 5')
 assert.deepEqual(await read(),after)
 await snap('result')
 await click('Собрать всё')
 assert.equal((await read()).materials[3],6)
 await click('В питомник')
 await p.reload()
 assert.equal((await read()).stock.at(-1).mutation,3)
 await click('Вернуть Янтарный улей')
 assert.equal((await read()).beds[4].mutation,3)
 if(width===390){
  state.bottles.fill(0)
  state.wings.fill(2)
  state.materials.fill(32)
  await load(state)
  await hive()
  await click('Приготовить недостающие · 2')
  assert.equal((await read()).queue[0].id,3)
  assert(await confirm.isDisabled())
  await advance(37000)
  assert(await confirm.isEnabled())
  assert.equal((await read()).beds[4].mutation,undefined)
  await confirm.click()
  assert.equal((await read()).materials[3],22)
 }
 const test=structuredClone(after)
 test.beds[5]={id:0,bloom:0,path:0,next:test.clock+30000,stored:0,tonic:-1,charges:0,gift:0}
 await load(test)
 await p.reload()
 await click('Янтарный улей 5')
 await snap('surge')
 const beforeSurge=await read()
 await click('Вызвать всплеск')
 const burst=await read()
 assert.equal(burst.beds[4].stored,beforeSurge.beds[4].stored-2)
 assert.equal(burst.beds[5].stored,beforeSurge.beds[5].stored+2)
 assert.equal(burst.beds[4].next,burst.clock+90000)
 await p.reload()
 await click('Янтарный улей 5')
 assert(await p.getByRole('button',{name:/^Восстановление/}).isDisabled())
 await advance(89000)
 assert.equal((await read()).beds[4].stored,burst.beds[4].stored)
 await advance(2000)
 assert.equal((await read()).beds[4].stored,burst.beds[4].stored+1)
 assert.deepEqual(errors,[])
 console.log(width,'V0.6 import, secrets, costs, harvest, nursery, reload OK')
 await p.close()
 }
}finally{await b.close()}
