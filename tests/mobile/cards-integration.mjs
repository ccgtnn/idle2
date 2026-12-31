import assert from 'node:assert/strict'

export async function cardsIntegration(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 const requests=[],errors=[]
 page.on('request',req=>requests.push(req.url()))
 page.on('pageerror',err=>errors.push(err.message))
 page.setDefaultTimeout(10000)
 try{
  await page.goto(base)
  await page.getByRole('button',{name:'Окрестности',exact:true}).tap()
  const link=page.getByRole('link',{name:/Хроники Скверны/})
  await link.waitFor()
  assert(!requests.some(url=>/\/cards\.html|\/assets\/cards-art\//.test(url)),'Main app downloaded optional card content')
  const href=await link.getAttribute('href')
  const roster=JSON.parse(decodeURIComponent(href.split('#roster=')[1]))
  assert.deepEqual(roster,[],'A new game must not inherit the demo collection')
  for(const width of [320,360,390,430]){
   await page.setViewportSize({width,height:568})
   const cards=await link.boundingBox()
   const defense=await page.getByRole('button',{name:/Лесная поляна/}).boundingBox()
   const depths=await page.getByRole('button',{name:/Подземелье/}).boundingBox()
   assert(cards.y>=defense.y+defense.height&&defense.y>=depths.y+depths.height,'Activities overlap at '+width)
   assert(cards.y+cards.height<=568,'Card entry clips at '+width)
  }
  await link.tap()
  await page.getByText('V0.30.1 · Карточная игра',{exact:true}).waitFor()
  assert(await page.getByText('0 героинь · 0 карт',{exact:true}).isVisible())
  assert(requests.some(url=>/\/assets\/cards-art\//.test(url)),'Hosted cards should request artwork on demand')
  await page.getByRole('button',{name:/Настройки/}).tap()
  assert.equal(await page.getByRole('switch',{name:/Расширенная коллекция/}).count(),0)
  await page.getByLabel('Назад',{exact:true}).tap()
  await page.getByRole('link',{name:'Вернуться в Фелларию'}).tap()
  await page.getByRole('button',{name:'Окрестности',exact:true}).waitFor()
  assert.deepEqual(errors,[])
 } finally{await page.close()}
}
