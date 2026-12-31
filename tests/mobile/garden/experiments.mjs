import {withSky} from './sky-migration.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v100.json',import.meta.url)))
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const width of [320,390,1240]){
 const p=await b.newPage({viewport:{width,height:width===320?568:840},hasTouch:width<600})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.setDefaultTimeout(16000)
 await p.clock.install({time:new Date(old.clock-10000)})
 await p.clock.pauseAt(new Date(old.clock))
 await p.goto(url)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('idle2.fellaria.alchemy.v1')))
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const snap=async name=>{
  await p.waitForTimeout(200)
  await p.screenshot({path:'/tmp/exp17-'+width+'-'+name+'.jpg',quality:85,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.experiments,.inputs,.traits,.book,.trial,.journey,.choices,.camp,.prize,.path,.rest,.team-button')].every(e=>e.scrollWidth<=e.clientWidth+1)
   &&[...document.images].every(el=>el.complete&&el.naturalWidth)))
 }
 async function load(value){
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))})
  await p.getByRole('dialog').waitFor({state:'hidden'})
 }
 await load(old)
 const expected={...structuredClone(old),...withSky(old),net:{best:Array(17).fill(0),run:null},journey:{best:[0,0,0],rare:[false,false,false],run:null}}
 assert.deepEqual(await read(),expected)
 await click('Алхимия')
 await click('Опыты')
 await p.getByLabel('Первый ингредиент').selectOption('2')
 await snap('choose')
 await click('Провести опыт')
 await snap('stock')
 await click('Пробный бой без расхода')
 assert.match(await p.locator('.dose').innerText(),/Энергия −3% · Здоровье −18%/)
 await click('Удар')
 await click('‹ Опыты')
 assert.equal((await read()).experiments.stock[77],1)
 await click('Повторить опыт')
 await click('Провести опыт')
 await click('Повторить опыт')
 assert.equal(await p.getByLabel('Бабочка для опыта').inputValue(),'6')
 await click('Провести опыт')
 await snap('stable')
 const made=await read()
 assert.equal(made.experiments.stock[87],1)
 assert.deepEqual(made.brews,old.brews)
 await click('Записи · 1/15')
 await snap('notes')
 await click('Смеси · 3')
 await p.getByRole('button',{name:/Потратить смесь/}).click()
 assert.equal((await read()).experiments.stock[87],0)
 await p.reload()
 await click('Алхимия')
 await click('Опыты')
 await click('Смеси · 2')
 await click('В поход')
 await click('Начать поход')
 for(const name of ['Удар','Удар','Удар','Лечение'])await click(name)
 await click('Споровый лес')
 await p.locator('.camp select').selectOption('132')
 await click('Разведка · Проверить без расхода')
 assert.equal((await read()).experiments.stock[77],1)
 await snap('camp')
 await click('Потратить 1 флакон и в бой · Споровик')
 const paid=await read()
 assert.equal(paid.experiments.stock[77],0)
 assert.deepEqual(paid.bottles,old.bottles)
 await p.reload()
 await click('Алхимия')
 await click('Поход')
 assert.deepEqual(await read(),paid)
 assert.deepEqual(errors,[])
 console.log(width,'experiment, trial, stabilization, growth, scouting, travel and reload OK')
 await p.close()
 }
}finally{await b.close()}
