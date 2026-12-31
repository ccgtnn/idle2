import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 const p=await b.newPage({viewport:{width:320,height:568},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(18000)
 await p.clock.install({time:new Date(1800000000000)})
 await p.clock.pauseAt(new Date(1800000010000))
 await p.goto(url)
 const read=()=>p.evaluate(()=>localStorage.getItem('idle2.fellaria.alchemy.v1'))
 const initial=await read()
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const open=async()=>{await click('Атлас');await click('Тайны');await click('Тренировка всплесков')}
 const dialog=p.getByRole('dialog')
 const snap=async name=>{
  await p.waitForTimeout(125)
  await p.screenshot({path:'/tmp/lesson23-'+name+'.jpg',quality:85})
  assert(await p.evaluate(()=>[...document.querySelectorAll('dialog,.puzzle,.goals,.lessons,.controls,.selector,.chain-book')].every(el=>el.scrollWidth<=el.clientWidth+1)))
 }
 await open()
 const moves=[[5,6,10,9],[1,5,6],[2,[1,'Искра'],5,[9,'Звёздная пыль']],[2,1,5,6],[[2,'Янтарь'],6,5,1],[[1,'Кристалл'],2,[6,'Кристалл'],5]]
 const add=async n=>dialog.getByRole('button',{name:new RegExp('^Добавить .* '+n+'$')}).click()
 for(const [k,list] of moves.entries()){
  await snap('board'+k)
  if(k===1){
   await add(1);await add(2)
   await click('Подсказка')
   assert.match(await dialog.getByRole('status').innerText(),/Отмени последний шаг/)
   await click('Проверить цепочку')
   await click('Исправить')
   await click('Отменить шаг')
   await click('Отменить шаг')
  }
  for(const move of list){
   if(Array.isArray(move)){
    await dialog.getByRole('combobox').selectOption({label:move[1]})
    await add(move[0])
   }else await add(move)
  }
  await click('Проверить цепочку')
  await snap('done'+k)
  assert.equal(await dialog.locator('.completed').count(),k+1)
  assert.equal(await read(),initial)
  console.log('Lesson',k+1,'OK')
  await click(k===5?'К атласу':'Следующая')
 }
 await p.reload()
 await open()
 assert.equal(await dialog.locator('.completed').count(),6)
 await click('Задача 3 · Пыль и искра')
 await click('Моё решение')
 assert.equal(await dialog.locator('.goals .done').count(),2)
 assert.equal(await dialog.locator('.result b').innerText(),'Связи · 3 из 3')
 assert.match(await dialog.locator('.goals').innerText(),/Искра 15\/15/)
 assert.equal(await read(),initial)
 assert.deepEqual(errors,[])
 console.log('Replay, persistence, isolation OK')
}finally{await b.close()}
