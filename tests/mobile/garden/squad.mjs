import {withSky} from './sky-migration.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const old=JSON.parse(readFileSync(new URL('garden-v090.json',import.meta.url)))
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
  await p.screenshot({path:'/tmp/squad-'+width+'-'+name+'.jpg',quality:85,fullPage:true})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.book,.trial,.picker,.roster,.roles,.compare,.seg')].every(e=>e.scrollWidth<=e.clientWidth+1)
   &&[...document.images].every(el=>el.complete&&el.naturalWidth)))
 }
 async function load(value){
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))})
  await p.getByRole('dialog').waitFor({state:'hidden'})
 }
 await load(old)
 const expected={...structuredClone(old),...withSky(old),net:{best:Array(17).fill(0),run:null},journey:{best:[0,0,0],rare:[false,false,false],run:null},seals:[...old.seals,-1,-1]}
 assert.deepEqual(await read(),expected)
 const fight=async()=>{
  await click('Алхимия')
  await click('Флаконы · 1')
  await click('Испытать · Медовый настой · Ученик')
 }
 await fight()
 await click('Терновник')
 await snap('choose')
 await click('Жемчужная роса · место 7')
 await click('Отменить выбор')
 assert.deepEqual(await read(),expected)
 await click('Терновник')
 await click('Роль · Заслон')
 await click('Жемчужная роса · место 7')
 await click('Вызвать Терновника')
 await snap('boss')
 for(const [role,i] of [4,6,7].entries())expected.beds[i].role=role
 assert.deepEqual(await read(),expected)
 await click('Совет')
 assert.match(await p.locator('.advice').innerText(),/Можно победить/)
 const green=await p.locator('.foe').getAttribute('src')
 for(let j=0;j<4;j++)await click('Удар')
 assert(await p.locator('.arena.rage').isVisible())
 assert.notEqual(await p.locator('.foe').getAttribute('src'),green)
 assert(await p.getByRole('button',{name:'Мой отряд'}).isDisabled())
 await snap('rage')
 await click('↶ Отменить ход')
 await click('Удар')
 await click('Заслон')
 await click('Удар')
 await p.getByText('★ Новая печать · Стойкость').waitFor()
 expected.seals[8]=1
 assert.deepEqual(await read(),expected)
 await snap('win')
 await p.reload()
 await click('Янтарный улей 5')
 await click('В питомник')
 await fight()
 await click('Терновник')
 assert(await p.locator('.picker').isVisible())
 assert.match(await p.locator('.picker').innerText(),/В питомнике/)
 await click('Отменить выбор')
 await click('Растения')
 await click('Вернуть Янтарный улей')
 await p.reload()
 await fight()
 await click('Терновник')
 assert(await p.locator('.arena').isVisible())
 await click('Мой отряд')
 await click('Вернуть учебный отряд')
 assert((await read()).beds.every(f=>f?.role===undefined))
 assert.equal((await read()).seals[8],1)
 assert.deepEqual(errors,[])
 console.log(width,'v9 upgrade, roster, both boss phases, seal, nursery and reset OK')
 await p.close()
 }
}finally{await b.close()}
