import assert from 'node:assert/strict'

const sets=[
 ['Иней','Страж ледника'],['Соль','Ледяной прилив'],
 ['Роксана','Пепельный феникс'],['Тесса','Кузнечный разряд'],
 ['Мокка','Дух чащи'],['Виола','Зеркальная печать'],
 ['Севра','Рысь дозора'],['Ривена','Медный разведчик'],
 ['Ясна','Лечебный компресс'],['Мелисса','Медовый рой'],
 ['Тася','Сумеречный капкан'],['Нивея','Тихая заводь']
]
export default async function v21Mobile({page}){
 const context=await page.context().browser().newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true})
 try{
  const p=await context.newPage();p.setDefaultTimeout(12000)
  const url=new URL(page.url());url.hash=''
  const button=name=>p.getByRole('button',{name,exact:true})
  const back=()=>p.getByLabel('Назад',{exact:true}).tap()
  const collection=()=>p.getByRole('button',{name:/Коллекция/}).tap()
  const settings=()=>p.getByText('Настройки',{exact:true}).tap()
  const advanced=()=>p.getByRole('switch',{name:/Расширенная коллекция/})
  const openHero=name=>button('Открыть набор '+name).tap()
  await p.goto(url.href)
  await collection();await openHero('Иней')
  assert(await p.locator('.card-grid .cc-card').count()>=8)
  assert.equal(await button('Страж ледника').locator('.card-lock').textContent(),'🔒 7★')
  await button('Страж ледника').tap()
  await p.getByText('Требуется 7★',{exact:true}).waitFor()
  await p.getByLabel('Закрыть').tap();await back();await openHero('Тася')
  assert(await p.locator('.card-grid .cc-card').count()>=3)
  assert.equal(await button('Сумеречный капкан').locator('.card-lock').textContent(),'🔒 2★')
  await back();await back();await settings();await advanced().check();await back()
  const total=await p.getByText(/^70 героинь · \d+ карт$/).textContent()
  assert(Number(total.match(/· (\d+)/)[1])>=316)
  await collection()
  for(const [hero,name] of sets){
   await openHero(hero)
   const card=button(name)
   assert.equal(await card.locator('.card-lock').count(),0)
   await card.tap()
   const dialog=p.getByRole('dialog')
   const art=dialog.locator('.cc-card img')
   await art.waitFor()
   await p.waitForFunction(()=>{const img=document.querySelector('[role=dialog] .cc-card img');return img?.complete&&img.naturalWidth>0})
   for(const width of [320,360,390,430]){
    await p.setViewportSize({width,height:800})
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
    const rule=await dialog.locator('.cc-card .card-rule').boundingBox()
    const bottom=dialog.locator('.cc-card .stat.attack,.cc-card .spell-school')
    const stats=await bottom.first().boundingBox()
    assert(rule&&stats&&rule.y+rule.height<=stats.y+1,hero+': '+name+' overlaps at '+width)
   }
   await p.getByLabel('Закрыть').tap();await back()
  }
  // Actual roster must still respect the thresholds; demo settings never leak.
  url.hash='roster='+encodeURIComponent(JSON.stringify([{id:'ssr46',stars:6},{id:'sr10',stars:1}]))
  await p.goto(url.href);await p.reload();await settings()
  assert.equal(await advanced().count(),0);await back()
  await collection();await openHero('Иней')
  assert.equal(await button('Страж ледника').locator('.card-lock').count(),1)
  await back();await openHero('Тася')
  assert.equal(await button('Сумеречный капкан').locator('.card-lock').count(),1)
  url.hash='roster='+encodeURIComponent(JSON.stringify([{id:'ssr46',stars:7},{id:'sr10',stars:2}]))
  await p.goto(url.href);await p.reload();await collection();await openHero('Иней')
  assert.equal(await button('Страж ледника').locator('.card-lock').count(),0)
  await back();await openHero('Тася')
  assert.equal(await button('Сумеречный капкан').locator('.card-lock').count(),0)
 }finally{await context.close()}
}
