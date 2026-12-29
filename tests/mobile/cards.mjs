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
 assert.equal(await page.locator('.arena-choice').count(),6)
 await page.getByRole('button',{name:'Ледяной предел'}).click()
 assert.equal(await page.getByRole('button',{name:'Ледяной предел'}).getAttribute('aria-pressed'),'true')
 await page.getByLabel('Назад').click()
 await page.getByRole('button',{name:/Кампания/}).click()
 await click('Начать бой')
 assert.equal(await page.locator('.board-slot').count(),16)
 assert.equal(await page.locator('.battle-shell').getAttribute('data-arena'),'ice')
 const idle=()=>page.locator('.battle-shell[aria-busy=false]').waitFor()
 const drag=async(from,to)=>{
  const a=await from.boundingBox(),b=await to.boundingBox()
  assert(a&&b)
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2)
  await page.mouse.down()
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2-15,{steps:3})
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:12})
  await page.mouse.up()
 }
 const bead=page.getByRole('button',{name:'Ледяная бусина',exact:true})
 const box=await bead.boundingBox(),oldMana=await page.locator('.player-fighter .hero-mana').textContent()
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
 await page.mouse.down()
 await page.locator('.detail-modal').waitFor()
 await page.mouse.up()
 await page.getByLabel('Закрыть').click()
 assert.equal(await page.locator('.player-fighter .hero-mana').textContent(),oldMana)
 assert.equal(await bead.count(),1)
 await click('Конец хода');await idle()
 const fox=page.getByRole('button',{name:'Лисёнок инея',exact:true})
 await drag(fox,page.getByLabel('Ваш отряд 8'))
 await page.getByLabel('Враг 1').click();await idle()
 assert(await page.getByLabel('Ваш отряд 8').locator('.unit-token').count())
 assert(await page.getByLabel('Враг 1').locator('.frozen').count())
 await click('Конец хода');await idle()
 const enemyHero=page.getByLabel('Герой ордена')
 await drag(page.getByLabel('Ваш отряд 8'),enemyHero);await idle()
 assert.equal(await enemyHero.locator('.hero-hp').textContent(),'22')
 await page.getByLabel('История боя').click()
 await page.getByText(/Лисёнок инея атакует/).waitFor()
 await page.getByLabel('Закрыть').click()
 // Test the worst-case geometry with all 16 slots occupied, including armor and status icons.
 // This is a local DOM-only layout test: it does not inject cards into the actual battle state.
 await page.locator('.board-slot').evaluateAll(nodes=>{
  const source=nodes.find(el=>el.querySelector('.unit-token')).querySelector('.unit-token')
  nodes.forEach(el=>{
   const token=source.cloneNode(true)
   token.querySelectorAll('.token-armor,.guard-mark,.frozen-mark').forEach(el=>el.remove())
   token.insertAdjacentHTML('beforeend','<span class="token-armor">2</span><span class="guard-mark">⛨</span><span class="frozen-mark">❄</span>')
   el.replaceChildren(token)
  })
 })
 for(const [width,height] of [[320,568],[390,844],[412,650],[430,932],[360,800]]){
  await page.setViewportSize({width,height})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  const geom=await page.evaluate(()=>{
   const rect=el=>el.getBoundingClientRect().toJSON()
   return {field:rect(document.querySelector('.battle-board')),shell:rect(document.querySelector('.battle-shell')),hand:rect(document.querySelector('.hand')),heroes:[...document.querySelectorAll('.hero-portrait')].map(rect),slots:[...document.querySelectorAll('.board-slot')].map(rect),tokens:[...document.querySelectorAll('.unit-token')].map(rect),badges:[...document.querySelectorAll('.token-stat,.token-armor,.guard-mark,.frozen-mark')].map(rect)}
  })
  assert(geom.shell.top>=-.5&&geom.hand.bottom<=height+.5,'Battle overflows viewport')
  for(const h of geom.heroes)assert(Math.abs((h.left+h.right)/2-width/2)<1,'Hero not centered')
  for(const r of [...geom.tokens,...geom.badges]){
   assert(r.left>=geom.field.left+geom.field.width*.147&&r.right<=geom.field.right-geom.field.width*.147,'Token overlaps side decor')
   assert(r.top>=geom.field.top+geom.field.width*.19&&r.bottom<=geom.field.bottom-geom.field.width*.19,'Token overlaps top or bottom decor')
  }
  for(let i=0;i<geom.tokens.length;i++)for(let j=i+1;j<geom.tokens.length;j++){
   const a=geom.tokens[i],b=geom.tokens[j]
   assert(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,'Token overlap')
  }
 }
 await page.getByLabel('В меню').click()
 await page.getByLabel('Назад').click()
 // A real touch gesture, including a quick tap immediately following a drag.
 const touchContext=await page.context().browser().newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 try{
  const touch=await touchContext.newPage()
  touch.setDefaultTimeout(5000)
  await touch.goto(page.url())
  await touch.getByRole('button',{name:/Кампания/}).tap()
  await touch.getByText('Начать бой',{exact:true}).tap()
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  const center=r=>({x:r.x+r.width/2,y:r.y+r.height/2})
  const a=center(await touch.getByRole('button',{name:'Лисёнок инея',exact:true}).boundingBox())
  const b=center(await touch.getByLabel('Ваш отряд 8').boundingBox())
  const cdp=await touchContext.newCDPSession(touch)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]})
  for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/12,y:a.y+(b.y-a.y)*i/12}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await touch.getByLabel('Враг 1').tap()
  await touch.getByLabel('Ваш отряд 8').locator('.unit-token').waitFor()
  assert(await touch.getByLabel('Враг 1').locator('.frozen').count())
 }finally{await touchContext.close()}
}
