import {withSky} from './sky-migration.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v080.json',import.meta.url)))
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
  await p.screenshot({path:'/tmp/trial-'+width+'-'+name+'.jpg',quality:85,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.book,.trial,.choices,.dose,.compare,.seg')].every(e=>e.scrollWidth<=e.clientWidth+1)
   &&[...document.images].every(el=>el.complete&&el.naturalWidth)))
 }
 async function load(value){
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))})
  await p.getByRole('dialog').waitFor({state:'hidden'})
 }
 await load(old)
 const migrated={...old,...withSky(old),net:{best:Array(17).fill(0),run:null},journey:{best:[0,0,0],rare:[false,false,false],run:null},seals:Array(10).fill(-1)}
 assert.deepEqual(await read(),migrated)
 const turn=async name=>{
  const action=p.getByRole('button',{name,exact:true})
  if(width<600)await action.tap()
  else await action.click()
 }
 await click('Алхимия')
 await click('Медовый настой')
 await click('Испытания')
 await p.getByText('Образец · Здоровье −3%').waitFor()
 await click('Совет')
 await p.locator('.advice').waitFor()
 assert.match(await p.locator('.advice').innerText(),/Можно победить/)
 await snap('start')
 await click('Шипокрыл')
 await turn('Заслон')
 await click('↶ Отменить ход')
 await click('Дубовый жук')
 for(let j=0;j<4;j++)await turn('Удар')
 await p.locator('.result').waitFor()
 assert.equal(await p.locator('.compare tbody tr').count(),6)
 assert.deepEqual(await read(),migrated)
 await click('‹ Алхимия')
 await click('Флаконы · 1')
 await snap('inventory')
 await click('Испытать · Медовый настой · Ученик')
 await p.getByText('Из запаса · Здоровье −10%').waitFor()
 await turn('Удар')
 assert(await p.locator('.dose select').isDisabled())
 await snap('turn')
 for(let j=0;j<3;j++)await turn('Удар')
 await p.getByText('★ Новая печать · Стойкость').waitFor()
 await snap('win')
 const expected={...migrated,seals:[1,-1,-1,-1,-1,-1,-1,-1,-1,-1]}
 assert.deepEqual(await read(),expected)
 await p.reload()
 assert.deepEqual(await read(),expected)
 await click('Алхимия')
 await click('Испытания')
 await click('Шипокрыл')
 await p.locator('.dose select').selectOption('-8')
 for(let j=0;j<8&&await p.locator('.choices').count();j++)await turn('Удар')
 assert.match(await p.locator('.result').innerText(),/Поражение/)
 await snap('loss')
 await click('Ещё бой')
 await click('Споровик')
 await turn('Лечение')
 await click('Начать заново')
 await click('Ледяная оса')
 assert.deepEqual(await read(),expected)
 if(width===390){
  const later=structuredClone(expected)
  later.brews.fill(20)
  later.bottles[3]=1
  await load(later)
  await click('Алхимия')
  await click('Флаконы · 2')
  await click('Испытать · Медовый настой · Мастер')
  await p.getByText('Из запаса · Здоровье +5%').waitFor()
  for(let j=0;j<4;j++)await turn('Удар')
  await p.getByText('★ Новая печать · Мастерство').waitFor()
  await p.reload()
  later.seals[1]=3
  assert.deepEqual(await read(),later)
 }
 assert.deepEqual(errors,[])
 console.log(width,'v8 migration, forecast, actual flask, victory, comparison, persistent seal and defeat OK')
 await p.close()
 }
}finally{await b.close()}
