import assert from 'node:assert/strict'

const sets=[
 ['Иней','Ледяная колыбель'],['Соль','Застывшая волна'],
 ['Роксана','Уголёк'],['Тесса','Обсидиановый разрушитель'],
 ['Мокка','Корневая ловушка'],['Виола','Серебряное отражение'],
 ['Селестия','Двойной образ'],['Фиби','Лунная воровка'],
 ['Вейра','Страж под покровом'],['Джуна','Аметистовый алтарь'],
 ['Тайра','Светильник надежды'],['Зора','Призматический автомат']
]
export default async function v27Mobile({page}){
 const context=await page.context().browser().newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true})
 try{
  let p=await context.newPage();p.setDefaultTimeout(20000)
  const url=new URL(page.url());url.hash=''
  const button=name=>p.getByRole('button',{name,exact:true})
  const back=()=>p.getByLabel('Назад',{exact:true}).tap()
  const collection=()=>p.getByRole('button',{name:/Коллекция/}).tap()
  const settings=()=>p.getByText('Настройки',{exact:true}).tap()
  const advanced=()=>p.getByRole('switch',{name:/Расширенная коллекция/})
  const openHero=name=>button('Открыть набор '+name).tap()
  await p.goto(url.href)
  await collection();await openHero('Соль')
  assert(await p.locator('.card-grid .cc-card').count()>=7)
  assert.equal(await button('Застывшая волна').locator('.card-lock').textContent(),'🔒 6★')
  await button('Застывшая волна').tap()
  await p.getByText('Требуется 6★',{exact:true}).waitFor()
  await p.getByLabel('Закрыть').tap();await back();await openHero('Зора')
  assert(await p.locator('.card-grid .cc-card').count()>=7)
  assert.equal(await button('Призматический автомат').locator('.card-lock').textContent(),'🔒 6★')
  await back();await openHero('Иней')
  assert.equal(await button('Ледяная колыбель').locator('.card-lock').textContent(),'🔒 8★')
  await back();await back();await settings();await advanced().check();await back()
  const total=await p.getByText(/^70 героинь · \d+ карт$/).textContent()
  assert(Number(total.match(/· (\d+)/)[1])>=390)
  await collection()
  for(const [hero,name] of sets){
   await openHero(hero)
   const card=button(name)
   assert.equal(await card.locator('.card-lock').count(),0)
   await card.tap()
   const dialog=p.getByRole('dialog')
   await dialog.locator('.cc-card img').waitFor()
   await p.waitForFunction(()=>{const img=document.querySelector('[role=dialog] .cc-card img');return img?.complete&&img.naturalWidth>0})
   for(const width of [320,360,390,430]){
    await p.setViewportSize({width,height:800})
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
    const gap=await dialog.locator('.cc-card').evaluate(el=>{
     const rules=el.querySelector('.card-rule'),stats=el.querySelector('.stat.attack,.spell-school')
     return rules&&stats?stats.getBoundingClientRect().top-rules.getBoundingClientRect().bottom:null
    })
    assert(gap!==null&&gap>=-1,hero+': '+name+' overlaps at '+width)
   }
   await p.getByLabel('Закрыть').tap();await back()
  }
  // Check the real roster cannot inherit expanded demo unlocks.
  url.hash='roster='+encodeURIComponent(JSON.stringify([{id:'ssr35',stars:5},{id:'ssr20',stars:5},{id:'ssr46',stars:7}]))
  await p.close();p=await context.newPage();p.setDefaultTimeout(20000);await p.goto(url.href);await settings()
  assert.equal(await advanced().count(),0);await back()
  await collection();await openHero('Соль')
  assert.equal(await button('Застывшая волна').locator('.card-lock').count(),1)
  await back();await openHero('Зора')
  assert.equal(await button('Призматический автомат').locator('.card-lock').count(),1)
  await back();await openHero('Иней');assert.equal(await button('Ледяная колыбель').locator('.card-lock').count(),1)
  url.hash='roster='+encodeURIComponent(JSON.stringify([{id:'ssr35',stars:6},{id:'ssr20',stars:6},{id:'ssr46',stars:8}]))
  await p.close();p=await context.newPage();p.setDefaultTimeout(20000);await p.goto(url.href);await collection();await openHero('Соль')
  assert.equal(await button('Застывшая волна').locator('.card-lock').count(),0)
  await back();await openHero('Зора')
  assert.equal(await button('Призматический автомат').locator('.card-lock').count(),0)
  await back();await openHero('Иней');assert.equal(await button('Ледяная колыбель').locator('.card-lock').count(),0)
 }finally{await context.close()}
}
