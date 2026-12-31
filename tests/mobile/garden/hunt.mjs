import {upgraded} from "./migrate.mjs"
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v070.json',import.meta.url)))
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const width of [390,320,1240]){
 const p=await b.newPage({viewport:{width,height:width===320?568:840},hasTouch:width<600})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.setDefaultTimeout(6500)
 await p.clock.install({time:new Date(old.clock-10000)})
 await p.clock.pauseAt(new Date(old.clock))
 await p.goto(url)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('idle2.fellaria.alchemy.v1')))
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const advance=ms=>p.clock.fastForward(ms)
 const snap=async name=>{
  await p.waitForTimeout(200)
  await p.screenshot({path:'/tmp/hunt-'+width+'-'+name+'.jpg',quality:85,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.book,.hunt,.trail,.controls,.payment')].every(e=>e.scrollWidth<=e.clientWidth+1)
   &&[...document.images].every(el=>el.complete&&el.naturalWidth)))
 }
 async function load(value){
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))})
  await p.getByRole('dialog').waitFor({state:'hidden'})
 }
 const cell=j=>p.locator('[data-cell="'+j+'"]')
 const tap=async j=>width<600?cell(j).tap():cell(j).click()
 await click('Ловушки')
 await click('Звёздная охота')
 await click('Медовая искра')
 await click('✧ Подсказка')
 assert(await cell(0).locator('.star').isVisible())
 await tap(5)
 await click('✧ Подсказка')
 assert(await cell(1).locator('.star').isVisible())
 await tap(1)
 await snap('practice')
 await load(old)
 assert.deepEqual(await read(),upgraded(old))
 await click('Атлас')
 await click('Бабочки')
 await click('Звёздная охота')
 const solution=[0,4,8,9,5,6,2,3,7,11,15,14]
 if(width===1240){
  const center=async j=>{const b=await cell(j).boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
  await p.mouse.move(...await center(1))
  await p.mouse.down()
  for(const j of solution.slice(0,4))await p.mouse.move(...await center(j),{steps:5})
  await p.mouse.up()
 }else for(const j of solution.slice(0,4))await tap(j)
 await snap('path')
 assert.deepEqual((await read()).hunts[2].path,solution.slice(0,4))
 await p.reload()
 await click('Ловушки')
 await click('Звёздная охота')
 for(const j of solution.slice(4))await tap(j)
 assert.deepEqual((await read()).hunts[2].path,solution)
 await snap('ready')
 await click('Поймать · Медовый настой ×1')
 const after=await read()
 assert.equal(after.hunts[2].wins,1)
 assert.equal(after.wings[19],1)
 assert.equal(await p.locator('.visitor img[alt="Медовая искра"]').count(),1)
 assert.equal(after.bottles[1],0)
 assert.deepEqual(after.materials,old.materials)
 await snap('prize')
 await p.getByRole('button',{name:/^Сок жизни/}).click()
 await click('Медовая искра · Варить ×2')
 assert.equal((await read()).job.amount,2)
 await advance(25000)
 await p.reload()
 const end=await read()
 assert.equal(end.wings[19],0)
 assert.equal(await p.locator('.visitor img[alt="Медовая искра"]').count(),0)
 assert.equal(end.bottles[17],2)
 assert.deepEqual(end.materials,old.materials)
 assert.deepEqual(errors,[])
 console.log(width,'V0.7, practice, hints, input, saved route, catch, double brew OK')
 await p.close()
 }
}finally{await b.close()}
