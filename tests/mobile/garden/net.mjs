import {withSky} from './sky-migration.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v120.json',import.meta.url)))
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const width of [390,320,1240]){
 const p=await b.newPage({viewport:{width,height:width===320?568:840},hasTouch:width<600})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.setDefaultTimeout(14000)
 await p.clock.install({time:new Date(old.clock-10000)})
 await p.clock.pauseAt(new Date(old.clock))
 await p.goto(url)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('idle2.fellaria.alchemy.v1')))
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const snap=async name=>{
  await p.waitForTimeout(200)
  await p.screenshot({path:'/tmp/net13-'+width+'-'+name+'.jpg',quality:85,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.book,.trial,.journey,.choices,.net,.flock,.baits,.field,.reward,.marks')].every(e=>e.scrollWidth<=e.clientWidth+1)
   &&[...document.images].every(el=>el.complete&&el.naturalWidth)))
 }
 async function load(value){
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))})
  await p.getByRole('dialog').waitFor({state:'hidden'})
 }
 await load(old)
 const s=await read()
 assert.deepEqual(s,{...old,...withSky(old),net:{best:Array(17).fill(0),run:null}})
 const open=async()=>{await click('Левая ловушка');await click('Ловля на лету')}
 const field=p.locator('.field')
 async function target(n){
  for(let i=0;i<120;i++){
   await p.clock.runFor(40)
   if(await field.isEnabled()&&await field.evaluate((el,num)=>el.classList.contains('zone'+num),n))return
  }
  throw Error('No target '+n)
 }
 await open()
 await click('Ловить · Белый опал')
 await click('Душистая')
 await snap('select')
 await click('Тренировка без расхода')
 await target(0)
 await click('Взмах сачка')
 await click('Завершить тренировку')
 assert.equal((await read()).net.run,null)
 assert.deepEqual((await read()).materials,s.materials)
 await click('Начать · Янтарь ×2')
 await target(2)
 await snap('ready')
 await click('Взмах сачка')
 const one=await read()
 assert.equal(one.wings[13],s.wings[13]+2)
 assert.deepEqual(one.net.run.marks,[2])
 assert.equal(one.materials[3],s.materials[3]-2)
 await click('Меню')
 await p.clock.runFor(300)
 await click('Закрыть')
 await p.reload()
 await open()
 assert.deepEqual((await read()).net,one.net)
 await click('Замедлить полёт')
 await target(1)
 await click('Поймать · Белый опал')
 await click('Отказаться от оставшихся попыток')
 await click('Продолжить')
 await target(2)
 await click('Взмах сачка')
 await snap('win')
 const win=await read()
 assert.equal(win.wings[13],s.wings[13]+5)
 assert.deepEqual(win.net.run.marks,[2,1,2])
 assert.equal(win.net.best[13],3)
 assert.deepEqual(win.cages,s.cages)
 assert.deepEqual(win.journey,s.journey)
 await p.reload()
 await open()
 await click('К рецепту · Сок жизни')
 assert.equal((await read()).net.run,null)
 assert.equal((await read()).wings[13],win.wings[13])
 await open()
 await p.locator('.net summary').click()
 await snap('album')
 await click('Выбрать · Капельница')
 assert.equal(await p.getByRole('button',{name:'Ловить · Капельница'}).getAttribute('aria-pressed'),'true')
 await click('Правая поляна')
 await p.locator('.net summary').click()
 await click('Выбрать · Белый опал')
 assert.equal(await p.getByRole('button',{name:'Ловить · Белый опал'}).getAttribute('aria-pressed'),'true')
 assert.deepEqual(errors,[])
 console.log(width,'v12 migration, practice, bait, miss, 3 hits, reload, recipe, album OK')
 await p.close()
 }
}finally{await b.close()}
