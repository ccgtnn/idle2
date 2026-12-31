import assert from 'node:assert/strict'

const sets=[
 ['Оникс','Ворон склепа'],['Рената','Реликварий жизни'],
 ['Флора','Корень веков'],['Беата','Янтарный урожай'],
 ['Грета','Удар бастиона'],['Ива','Нефритовый бастион'],
 ['Райна','Знаменосец прайда'],['Эстель','Рифовая фехтовальщица'],
 ['Юна','Болотная орхидея'],['Никса','Чёрный дождь'],
 ['Дара','Лазурный идол'],['Нума','Идол священной рощи']
]
export default async function v28Mobile({page}){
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
  await collection();await openHero('Оникс')
  assert(await p.locator('.card-grid .cc-card').count()>=7)
  assert.equal(await button('Ворон склепа').locator('.card-lock').textContent(),'🔒 6★')
  await button('Ворон склепа').tap()
  await p.getByText('Требуется 6★',{exact:true}).waitFor()
  await p.getByLabel('Закрыть').tap();await back();await openHero('Нума')
  assert(await p.locator('.card-grid .cc-card').count()>=7)
  assert.equal(await button('Идол священной рощи').locator('.card-lock').textContent(),'🔒 6★')
  await back();await back();await settings();await advanced().check();await back()
  const total=await p.getByText(/^70 героинь · \d+ карт$/).textContent()
  assert(Number(total.match(/· (\d+)/)[1])>=402)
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
  url.hash='roster='+encodeURIComponent(JSON.stringify([{id:'ssr45',stars:5},{id:'ssr40',stars:5}]))
  await p.close();p=await context.newPage();p.setDefaultTimeout(20000);await p.goto(url.href);await settings()
  assert.equal(await advanced().count(),0);await back()
  await collection();await openHero('Оникс')
  assert.equal(await button('Ворон склепа').locator('.card-lock').count(),1)
  await back();await openHero('Нума')
  assert.equal(await button('Идол священной рощи').locator('.card-lock').count(),1)
  url.hash='roster='+encodeURIComponent(JSON.stringify([{id:'ssr45',stars:6},{id:'ssr40',stars:6}]))
  await p.close();p=await context.newPage();p.setDefaultTimeout(20000);await p.goto(url.href);await collection();await openHero('Оникс')
  assert.equal(await button('Ворон склепа').locator('.card-lock').count(),0)
  await back();await openHero('Нума')
  assert.equal(await button('Идол священной рощи').locator('.card-lock').count(),0)
 }finally{await context.close()}
}
