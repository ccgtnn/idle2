import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v041.json',import.meta.url)))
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
  await p.screenshot({path:'/tmp/gift-'+width+'-'+name+'.jpg',quality:85,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.book,.gifts,.rare-list')].every(e=>e.scrollWidth<=e.clientWidth+1)
   &&[...document.images].every(el=>el.complete&&el.naturalWidth)))
 }
 async function load(value){
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))})
  await p.getByRole('dialog').waitFor({state:'hidden'})
 }
 await load(old)
 await p.reload()
 const now=await read()
 assert.equal(now.version,17)
 assert.deepEqual(now.materials,old.materials)
 assert.deepEqual(now.beds,old.beds.map(f=>f&&({...f,gift:0})))
 assert.deepEqual(now.stock,old.stock.map(f=>({...f,gift:0})))
 await click('Левая ловушка');await click('Забрать улов')
 await click('Правая ловушка');await click('Забрать улов')
 for(let j=0;j<2;j++){await advance(125000);await click('Собрать всё')}
 await click('Жаролёдный лотос 5')
 await click('Приготовить недостающие · 2')
 assert.equal((await read()).queue[0].id,6)
 await advance(49000)
 await click('Жаролёдный лотос 5')
 const before=await read()
 await snap('choice')
 await click('Открыть · Редкий зов')
 await click('К ловушке · Полярная заря')
 await click('Полярная заря')
 await advance(33000)
 await click('Забрать улов')
 assert.equal((await read()).wings[11],1)
 await click('Атлас');await click('Бабочки')
 await snap('atlas')
 await p.getByRole('button',{name:/^Речной жемчуг К рецепту/}).click()
 await snap('lab')
 await click('Варить ×2');await p.reload();await advance(25000)
 assert.equal((await read()).bottles[30],2)
 await load(before)
 await click('Жаролёдный лотос 5')
 await click('Живой источник');await click('Открыть · Живой источник')
 await advance(125000);await click('Собрать всё')
 await snap('source')
 await click('Настоять из урожая · 24 с');await advance(25000)
 assert.equal((await read()).bottles[30],1)
 assert.equal((await read()).beds[4].gift,2)
 assert.deepEqual(errors,[])
 console.log(width,'old export, two gifts, rare capture, double brew, source OK')
 await p.close()
 }
}finally{await b.close()}
