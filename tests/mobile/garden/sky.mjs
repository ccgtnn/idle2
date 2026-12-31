import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const width of [320,390,1240]){
  const p=await b.newPage({viewport:{width,height:width===320?568:930},hasTouch:width<600})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.setDefaultTimeout(14000)
  await p.clock.install({time:new Date(1800000000000)})
  await p.clock.pauseAt(new Date(1800000010000))
  await p.goto(pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href)
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('idle2.fellaria.alchemy.v1')))
  const button=name=>p.getByRole('button',{name,exact:true})
  const click=name=>button(name).click()
  const advance=ms=>p.clock.fastForward(ms)
  async function snap(name){
   await p.waitForTimeout(200)
   await p.screenshot({path:'/tmp/sky16-'+width+'-'+name+'.jpg',quality:88,fullPage:true})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
    [...document.querySelectorAll('.book,.skybook,.album,.forecast,.links,.omen')].every(e=>e.scrollWidth<=e.clientWidth+1)&&
    [...document.images].every(el=>el.complete&&el.naturalWidth)))
  }
  await click('Открыть аномалию')
  await click('Вырастить стихийное растение')
  await click('Собрать всё')
  await click('Вырастить Инеевое древо')
  await advance(51000)
  await click('Аномалии сада')
  await snap('active')
  const prior=await read()
  assert.equal(prior.cages[0].catches.length,3)
  await click('Поймать в ловушку')
  const won=await read()
  assert.deepEqual(won.cages,prior.cages)
  assert.equal(won.wings[21],1)
  await p.reload()
  await click('Правая ловушка')
  await click('Аномалии сада')
  assert.equal(await button('Поймать в ловушку').count(),0)
  await click('Медовый настой')
  await click('Янтарница · Варить ×2')
  await advance(31000)
  assert.equal((await read()).bottles[0],2)
  await click('Атлас')
  await click('Бабочки')
  await click('Аномалии сада')
  await snap('waiting')
  await click('Живой полив · Приманка')
  assert.equal(await button('Приманка').getAttribute('aria-pressed'),'true')
  await click('Назад')
  await advance(150000)
  await click('Поймать в ловушку')
  assert.equal((await read()).wings[22],1)
  await advance(240000)
  await snap('storm')
  await click('Поймать в ловушку')
  assert.deepEqual((await read()).sky.haul,[1,1,1])
  assert.deepEqual(errors,[])
  console.log(width,'OK: first evolution, full trap, reload, brewing, forecast, care, three anomalies')
  await p.close()
 }
}finally{await b.close()}
