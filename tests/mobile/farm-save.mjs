import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Farm.html').href
const key='idle2.fellaria.farm'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height] of [[320,568],[360,800],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,acceptDownloads:true})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.install()
  await page.goto(url)
  const button=name=>page.getByRole('button',{name,exact:true})
  const openSave=async()=>{
   const summary=page.locator('.save-panel summary')
   if(!await page.locator('.save-panel').evaluate(el=>el.open))await summary.click()
  }
  const snapshot=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  await button('Яйца').click()
  await button('Рынок').click()
  await button('Макс. 10').click()
  await button('Отправить 1 / 4 · 10 мон.').click()
  await button('Пауза').click()
  await openSave();await button('Сохранить сейчас').click()
  const a=await snapshot()
  assert.equal(a.farm.money,60);assert.equal(a.farm.payment,10);assert(a.farm.trip>0);assert.equal(a.prefs.paused,true)
  await page.reload()
  await button('Продолжить').waitFor()
  assert.equal(await page.locator('main>header span').first().innerText(),'60')
  await button('Продолжить').click()
  await page.clock.runFor(12000)
  assert.equal(await page.locator('main>header span').first().innerText(),'70')
  await button('Пауза').click()
  await openSave();await button('Сохранить сейчас').click()
  const before=await snapshot()
  assert.equal(before.farm.revenue,10);assert.equal(before.farm.payment,0);assert.equal(before.farm.trips,1)
  if(width===390)await page.screenshot({path:'/tmp/fellaria-save-menu.png'})
  const exported=page.waitForEvent('download')
  await button('Экспорт файла').click()
  const download=await exported
  const text=readFileSync(await download.path(),'utf8')
  assert.equal(JSON.parse(text).farm.money,70)
  await button('Заново · свободная игра').click()
  await button('Начать новую партию').click()
  assert.equal(await page.locator('main>header span').first().innerText(),'60')
  await button('Пауза').click();await openSave()
  const input=page.locator('.save-panel input')
  await input.setInputFiles({name:'test-farm.json',mimeType:'application/json',buffer:Buffer.from(text)})
  await button('Подтвердить загрузку').click()
  assert.equal(await page.locator('main>header span').first().innerText(),'70')
  assert.equal((await snapshot()).farm.trips,1)
  await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"bad":true}')})
  await button('Подтвердить загрузку').click()
  assert.match(await page.locator('.save-problem').innerText(),/Некорректный файл/)
  assert.equal((await snapshot()).farm.money,70)
  // A corrupted slot is protected, and the verified predecessor can be restored.
  if(width===390){
   const good=await page.evaluate(key=>localStorage.getItem(key),key)
   await page.evaluate(({key,good})=>{
    localStorage.setItem(key+'.backup',good)
    localStorage.setItem(key,'{"broken":true}')
   },{key,good})
   await page.reload()
   await button('Пауза').click();await openSave()
   assert.match(await page.locator('.save-problem').innerText(),/повреждена/)
   await button('Резервная копия').click();await button('Подтвердить загрузку').click()
   assert.equal((await snapshot()).farm.money,70)
   assert.equal(await page.locator('.save-state.saved').count(),1)
  }
  await button('Продолжить').click()
  await button('Календарь сезонов').click()
  assert.match(await page.locator('.season-hero').innerText(),/Весна/)
  const dims=await page.locator('article.calendar').evaluate(el=>{
   const box=el.getBoundingClientRect(),pg=el.querySelector('.season-page').getBoundingClientRect()
   return {width:box.width,page:pg.width,scroll:el.scrollWidth,client:el.clientWidth,tiles:[...el.querySelectorAll('.season-strip>div')].map(x=>x.getBoundingClientRect().width)}
  })
  assert(dims.page>dims.width*.8);assert(dims.scroll<=dims.client+1)
  assert.equal(dims.tiles.length,4);assert(dims.tiles.every(w=>w>42&&Math.abs(w-dims.tiles[0])<2))
  assert(await page.locator('.glade').evaluate(el=>el.getBoundingClientRect().width>250))
  const clock=await page.locator('.clock').innerText()
  await page.clock.runFor(1600)
  assert.notEqual(await page.locator('.clock').innerText(),clock)
  if(width===390)await page.screenshot({path:'/tmp/fellaria-calendar.png'})
  assert.deepEqual(errors,[])
  console.log('Save + calendar UI',width,height,'OK')
  await context.close()
 }
 // In-memory boundary fixture only; the delivered HTML begins with the normal first spring.
 const html=readFileSync('dist-sandboxes/Fellaria-Farm.html','utf8')
 const mark='tick:0,id:1'
 assert.equal(html.split(mark).length,2)
 for(const [tick,season,title,key] of [[1799,'Лето','Летняя ярмарка','summer'],[3599,'Осень','Фестиваль ремёсел','autumn'],[5399,'Зима','Зимний обоз','winter']]){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  await page.clock.install();await page.setContent(html.replace(mark,'tick:'+tick+',id:1'))
  await page.clock.runFor(400)
  assert.match(await page.locator('.season-entry').innerText(),new RegExp(season))
  assert(await page.locator('.glade.season-'+key).evaluate(el=>el.getBoundingClientRect().width>350))
  await page.screenshot({path:'/tmp/fellaria-'+key+'.png'})
  await page.getByRole('button',{name:'Календарь сезонов'}).click()
  assert.match(await page.locator('.season-hero').innerText(),new RegExp(title))
  assert.equal(await page.locator('.season-strip>div.current').count(),1)
  console.log('Season boundary UI',season,'OK')
  await page.close()
 }
}finally{await browser.close()}
