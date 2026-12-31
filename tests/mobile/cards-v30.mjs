import assert from 'node:assert/strict'

const sets=[
 ['Брида','Рысь-следопыт'],['Сафира','Сапфировая арбалетчица'],
 ['Тильда','Ремонтный паук'],['Искра','Разрядная турель'],
 ['Дрёма','Ловец снов'],['Петра','Зеркальный караул'],
 ['Одетта','Путеводная звезда'],['Элида','Капитан рифов'],
 ['Нелла','Маятник равновесия'],['Астрая','Астральная призма'],
 ['Мэйлин','Нефритовый олень'],['Кора','Раковина прилива'],
 ['Лиора','Сияющее цветение'],['Хельга','Хранительница эфира']
]
export default async function v30Mobile({page}){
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
  await collection();await openHero('Брида')
  assert(await p.locator('.card-grid .cc-card').count()>=7)
  assert.equal(await button('Рысь-следопыт').locator('.card-lock').textContent(),'🔒 6★')
  await button('Рысь-следопыт').tap()
  await p.getByText('Требуется 6★',{exact:true}).waitFor()
  for(const width of [320,360,390,430]){
   await p.setViewportSize({width,height:568})
   const dialog=p.getByRole('dialog')
   const card=await dialog.locator('.cc-card').boundingBox()
   const close=await dialog.getByLabel('Закрыть').boundingBox()
   const lock=await dialog.locator('.card-lock').boundingBox()
   const details=await dialog.locator('.detail-info').boundingBox()
   assert(card&&close&&lock&&details,'Detail controls must be visible')
   assert(close.y+close.height<=card.y,'Close covers the portrait at '+width)
   assert(close.y+close.height<=lock.y,'Close covers the lock at '+width)
   assert(card.y+card.height<=details.y,'The card covers detail text at '+width)
  }
  await p.setViewportSize({width:360,height:800})
  await p.getByLabel('Закрыть').tap();await back();await openHero('Хельга')
  assert(await p.locator('.card-grid .cc-card').count()>=7)
  assert.equal(await button('Хранительница эфира').locator('.card-lock').textContent(),'🔒 6★')
  await back();await back();await settings();await advanced().check();await back()
  const total=await p.getByText(/^70 героинь · \d+ карт$/).textContent()
  assert(Number(total.match(/· (\d+)/)[1])>=428)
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
  url.hash='roster='+encodeURIComponent(JSON.stringify([{id:'ssr08',stars:5},{id:'ssr50',stars:5}]))
  await p.close();p=await context.newPage();p.setDefaultTimeout(20000);await p.goto(url.href);await settings()
  assert.equal(await advanced().count(),0);await back()
  await collection();await openHero('Брида')
  assert.equal(await button('Рысь-следопыт').locator('.card-lock').count(),1)
  await back();await openHero('Хельга')
  assert.equal(await button('Хранительница эфира').locator('.card-lock').count(),1)
  url.hash='roster='+encodeURIComponent(JSON.stringify([{id:'ssr08',stars:6},{id:'ssr50',stars:6}]))
  await p.close();p=await context.newPage();p.setDefaultTimeout(20000);await p.goto(url.href);await collection();await openHero('Брида')
  assert.equal(await button('Рысь-следопыт').locator('.card-lock').count(),0)
  await back();await openHero('Хельга')
  assert.equal(await button('Хранительница эфира').locator('.card-lock').count(),0)
 }finally{await context.close()}
}
