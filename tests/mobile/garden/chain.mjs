import {upgraded} from './migrate.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const initial=upgraded(JSON.parse(readFileSync(new URL('garden-v060.json',import.meta.url))))
initial.watered=5
initial.caught.fill(true,0,17)
initial.brews.fill(12)
initial.known.fill(true)
initial.journal={step:3,focus:0,found:[true,true,false,false],active:1}
const hive={...initial.beds[4],mutation:3,stored:4}
initial.beds[4]=hive
initial.beds[5]={...hive,id:2,bloom:5,mutation:2,stored:0}
initial.beds[9]={...hive,id:5,bloom:7,mutation:4,stored:2,charges:3,tonic:1}
initial.beds[8]={...hive,mutation:1,stored:2}
initial.job={id:0,amount:1,grade:2,ready:initial.clock+10000}
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const width of [320,390,1240]){
  const p=await b.newPage({viewport:{width,height:width===320?568:890},hasTouch:width<600})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(16000)
  await p.clock.install({time:new Date(initial.clock-10000)})
  await p.clock.pauseAt(new Date(initial.clock))
  await p.goto(url)
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('idle2.fellaria.alchemy.v1')))
  const btn=name=>p.getByRole('button',{name,exact:true})
  const click=name=>btn(name).click()
  const snap=async name=>{
   await p.waitForTimeout(150)
   await p.screenshot({path:'/tmp/chain-'+width+'-'+name+'.jpg',quality:84})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
    [...document.querySelectorAll('dialog[open],.chain-book,.row-top,.controls,.sequence,.harvest-bar')].every(el=>el.scrollWidth<=el.clientWidth+1)&&
    [...document.images].every(el=>el.complete&&el.naturalWidth)))
  }
  const fresh=await read()
  await click('Атлас')
  await click('Тайны')
  await click('Тренировка всплесков')
  await snap('tutorial')
  await click('Добавить Янтарный улей 5')
  await click('Добавить Лунный парус 6')
  await click('Добавить Око Бездны 10')
  await click('Добавить Часоцвет 9')
  await click('Проверить цепочку')
  await p.getByText('Связи · 3 из 3',{exact:true}).waitFor()
  await snap('success')
  assert(await p.locator('.result').evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('.chain-head').getBoundingClientRect().bottom-1))
  await click('Ещё раз')
  assert(await btn('Проверить цепочку').isDisabled())
  await click('Закрыть цепочку')
  assert.deepEqual(await read(),fresh)
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'garden.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(initial))})
  await p.getByRole('dialog').waitFor({state:'hidden'})
  await click('Цепочка всплесков')
  await snap('open')
  const dialog=p.getByRole('dialog')
  const reserve=dialog.getByRole('button',{name:'Запас для всплеска 5'})
  await reserve.click()
  assert.equal((await read()).beds[4].reserve,true)
  await click('Закрыть цепочку')
  await click('Собрать всё')
  assert.equal((await read()).beds[4].stored,2)
  assert.equal((await read()).materials[3],initial.materials[3]+4)
  // Reset the other crops so all four abilities can be exercised together.
  const saved=await read()
  await p.reload()
  assert.deepEqual(await read(),saved)
  await click('Меню')
  await p.locator('input[type=file]').setInputFiles({name:'garden.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(initial))})
  await dialog.waitFor({state:'hidden'})
  await click('Цепочка всплесков')
  const sail='Добавить Лунный парус 6'
  assert(await btn(sail).isDisabled())
  await click('Добавить Янтарный улей 5')
  assert(await btn(sail).isEnabled())
  await click('Отменить шаг')
  assert(await btn(sail).isDisabled())
  await click('Добавить Янтарный улей 5')
  await click(sail)
  await dialog.getByRole('combobox').selectOption({label:'Искра'})
  await click('Добавить Око Бездны 10')
  await click('Добавить Часоцвет 9')
  assert.deepEqual(await read(),initial)
  await dialog.evaluate(el=>el.scrollTop=0)
  await snap('planned')
  await click('Запустить цепочку')
  await dialog.waitFor({state:'hidden'})
  const after=await read()
  assert.equal(after.materials[4],initial.materials[4]+15)
  assert.equal(after.brews[0],initial.brews[0]+1)
  assert.deepEqual(after.cages[0].catches,[12])
  assert.deepEqual([4,5,9,8].map(i=>after.beds[i].next-after.clock),[75000,60000,60000,75000])
  await p.reload()
  assert.deepEqual(await read(),after)
  await snap('garden')
  assert.deepEqual(errors,[])
  console.log(width,'reserve, partial harvest, combo, undo, save and cooldown OK')
  await p.close()
 }
}finally{await b.close()}
