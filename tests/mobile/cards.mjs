import assert from 'node:assert/strict'
export default async({page,click,see})=>{
 await see('Хроники Скверны')
 await page.getByRole('button',{name:/Коллекция/}).click()
 assert.equal(await page.locator('.card-grid .cc-card').count(),7)
 for(const card of await page.locator(".card-grid .cc-card").all()){
  const rule=await card.locator(".card-rule").boundingBox();const stats=await card.locator(".stat.attack").count()?await card.locator(".stat.attack").boundingBox():null;
  if(rule&&stats)assert(rule.y+rule.height<=stats.y+1,"Rules overlap stats")
 }
 const image=page.locator('.card-grid img').first()
 assert(await image.evaluate(el=>el.complete&&el.naturalWidth>0))
 await page.getByLabel('Найти героиню').fill('иней')
 assert.equal(await page.locator('.card-grid .cc-card').count(),1)
 await page.getByRole('button',{name:'Открыть набор Иней'}).click()
 assert.equal(await page.locator('.card-grid .cc-card').count(),7)
 for(const card of await page.locator(".card-grid .cc-card").all()){
  const rule=await card.locator(".card-rule").boundingBox();const stats=await card.locator(".stat.attack").count()?await card.locator(".stat.attack").boundingBox():null;
  if(rule&&stats)assert(rule.y+rule.height<=stats.y+1,"Rules overlap stats")
 }
 await page.getByRole('button',{name:'Владыка льда',exact:true}).click()
 await see('Требуется 6★')
 await page.getByLabel('Закрыть').click()
 await page.getByLabel('Назад').click()
 await page.getByLabel('Назад').click()
 await click('Настройки')
 const hints=page.getByRole('switch',{name:/Подсказки/})
 await hints.uncheck();assert(!(await hints.isChecked()));await hints.check()
 await page.getByLabel('Назад').click()
 await page.getByRole('button',{name:/Кампания/}).click()
 await click('Начать бой')
 assert.equal(await page.locator('.board-slot').count(),16)
 await click('Конец хода')
 await page.getByRole('button',{name:'Лисёнок инея',exact:true}).click()
 await page.getByLabel('Ваш отряд 8').click()
 await page.getByLabel('Враг 1').click()
 assert.equal(await page.locator('.player-fighter + .board-row').count(),0)
 assert(await page.getByLabel('Ваш отряд 8').locator('.unit-token').count())
 assert(await page.getByLabel('Враг 1').locator('.frozen').count())
 await click('Конец хода')
 for(const [width,height] of [[320,568],[390,844],[412,650],[360,800]]){
  await page.setViewportSize({width,height})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  for(const rect of await page.locator('.board-slot').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().toJSON())))assert(rect.left>=0&&rect.right<=width)
 }
 await page.getByLabel('В меню').click()
 await page.getByLabel('Назад').click()
}
