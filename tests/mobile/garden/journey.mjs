import {withSky} from './sky-migration.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v100.json',import.meta.url)))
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
 const snap=async name=>{
  await p.waitForTimeout(200)
  await p.screenshot({path:'/tmp/trip-'+width+'-'+name+'.jpg',quality:85,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.book,.trial,.journey,.choices,.camp,.prize,.path,.rest,.team-button')].every(e=>e.scrollWidth<=e.clientWidth+1)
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
 const book=async()=>{await click('Алхимия');await click('Поход')}
 const moves=async path=>{for(const i of path)await click(['Удар','Заслон','Лечение'][+i])}
 await book()
 await snap('start')
 await click('Начать поход')
 await click('Совет')
 assert.match(await p.locator('.advice').innerText(),/Можно победить/)
 await moves('0002')
 await snap('camp')
 await click('Горелая роща')
 await click('Грозовой камень')
 await click('Споровый лес')
 await p.locator('.camp select').selectOption('1')
 await click('Разведка · Проверить без расхода')
 assert.match(await p.locator('.prediction').innerText(),/Можно победить/)
 assert.equal((await read()).bottles[1],1)
 await snap('choice')
 await click('Потратить 1 флакон и в бой · Споровик')
 assert.equal((await read()).bottles[1],0)
 await moves('00')
 const during=await read()
 await p.reload()
 await book()
 assert.deepEqual(await read(),during)
 await click('↶ Отменить ход')
 await click('Повторить бой')
 await click('Начать бой с другим отдыхом · Родник')
 await click('Начать бой с другим отдыхом · Грозовой камень')
 await moves('0010')
 await click('В бой · Терновник')
 await moves('0001')
 await snap('boss')
 await moves('00')
 await snap('prize')
 const victory=await read()
 await p.reload()
 await book()
 assert.deepEqual(await read(),victory)
 await click('Забрать награду')
 const final=await read()
 assert.deepEqual(final.journey,{best:[0,14,0],rare:[false,true,false],run:null})
 assert.equal(final.wings[13],old.wings[13]+1)
 assert.equal(final.materials[2],old.materials[2]+6)
 assert.equal(final.bottles[1],0)
 assert.deepEqual(final.seals,old.seals)
 await p.reload()
 assert.deepEqual(await read(),final)
 await book()
 await click('Выбрать отряд')
 await click('Вернуть учебный отряд')
 assert(await p.getByRole('button',{name:'Начать поход'}).isDisabled())
 await click('Выбрать отряд')
 await click('Сохранить отряд')
 await click('Начать поход')
 await click('Прервать поход')
 await click('Сбросить поход')
 assert.equal((await read()).journey.run,null)
 assert.deepEqual(errors,[])
 console.log(width,'v10 migration, camps, single potion, reload, boss reward, reset OK')
 await p.close()
 }
}finally{await b.close()}
