import assert from 'node:assert/strict'
import campaignMobile from './cards-campaign.mjs'
import deckMobile from './cards-decks.mjs'
import openingMobile,{keepOpening} from './cards-opening.mjs'
import v12Mobile from './cards-v12.mjs'
import earlyMobile from './cards-v14.mjs'
import v17Mobile from './cards-v17.mjs'
import v20Mobile from './cards-v20.mjs'
import v21Mobile from './cards-v21.mjs'
import v22Mobile from './cards-v22.mjs'
import v23Mobile from './cards-v23.mjs'
import v24Mobile from './cards-v24.mjs'
import v25Mobile from './cards-v25.mjs'
import v26Mobile from './cards-v26.mjs'
import v27Mobile from './cards-v27.mjs'
import v28Mobile from './cards-v28.mjs'
import v29Mobile from './cards-v29.mjs'
import v30Mobile from './cards-v30.mjs'
import v16Mobile from './cards-v16.mjs'
import newArchetypesMobile from './cards-v15.mjs'
export default async({page,click,see})=>{
 await see('Хроники Скверны')
 await page.getByRole('button',{name:/Коллекция/}).click()
 assert.equal(await page.locator('.card-grid .cc-card').count(),70)
 for(const card of await page.locator(".card-grid .cc-card").all()){
  const rule=await card.locator(".card-rule").boundingBox();const stats=await card.locator(".stat.attack").count()?await card.locator(".stat.attack").boundingBox():null;
  if(rule&&stats)assert(rule.y+rule.height<=stats.y+1,"Rules overlap stats")
 }
 const image=page.locator('.card-grid img').first()
 assert(await image.evaluate(el=>el.complete&&el.naturalWidth>0))
 for(const [r,n] of [['SSR',50],['SR',12],['R',8],['Все',70]]){
  await page.getByRole('group',{name:'Ранг героини'}).getByRole('button',{name:new RegExp('^'+r+' '+n+'$')}).click()
  assert.equal(await page.locator('.card-grid .cc-card').count(),n)
 }
 await page.getByLabel('Найти героиню').fill('броня')
 assert.equal(await page.locator('.card-grid .cc-card').count(),2)
 await page.getByRole('button',{name:'Открыть набор Грета'}).waitFor()
 await page.getByLabel('Найти героиню').fill('иней')
 assert.equal(await page.locator('.card-grid .cc-card').count(),1)
 await page.getByRole('button',{name:'Открыть набор Иней'}).click()
 assert(await page.locator('.card-grid .cc-card').count()>=7)
 for(const card of await page.locator(".card-grid .cc-card").all()){
  const rule=await card.locator(".card-rule").boundingBox();const stats=await card.locator(".stat.attack").count()?await card.locator(".stat.attack").boundingBox():null;
  if(rule&&stats)assert(rule.y+rule.height<=stats.y+1,"Rules overlap stats")
 }
 await page.getByRole('button',{name:'Владыка льда',exact:true}).click()
 await see('Требуется 6★')
 await page.getByLabel('Закрыть').click()
 await page.getByLabel('Назад').click()
 await page.getByLabel('Найти героиню').fill('')
 for(const name of ['Райна','Эстель','Селестия','Флора','Роксана','Оникс','Соль','Тесса','Фиби','Вейра','Мокка','Тайра','Джуна','Виола','Зора','Рената','Беата','Грета','Ива','Юна','Никса','Дара','Нума','Фрея','Люцетта','Лота','Кицуна','Веста','Рута','Кайя','Плюма','Сана','Нерис','Марен','Луми','Брида','Сафира','Тильда','Искра','Дрёма','Петра','Одетта','Элида','Нелла','Астрая','Мэйлин','Кора','Лиора','Хельга']){
  await page.getByRole('button',{name:'Открыть набор '+name}).click()
  assert(await page.locator('.card-grid .cc-card').count()>=5)
  await page.waitForFunction(()=>[...document.querySelectorAll('.card-grid img')].every(i=>i.complete&&i.naturalWidth>0))
  for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844})
   for(const card of await page.locator('.card-grid .cc-card').all()){
    const rule=await card.locator('.card-rule').boundingBox(),face=await card.boundingBox(),stats=await card.locator('.stat.attack').count()?await card.locator('.stat.attack').boundingBox():null
    assert(rule.y>=face.y,'Card description clips at top')
    if(stats)assert(rule.y+rule.height<=stats.y+1,'Card description overlaps stats')
   }
  }
  await page.getByLabel('Назад').click()
 }
 for(const name of ['Эйра','Севра','Вельма','Мира','Шана','Ривена','Сильва','Брина','Энни','Делла','Лисса','Ясна','Мелисса','Агата','Рони','Тася','Нивея','Элирия','Бонита','Лианна']){
  await page.getByRole('button',{name:'Открыть набор '+name}).click()
  assert(await page.locator('.card-grid .cc-card').count()>=2)
  await page.waitForFunction(()=>[...document.querySelectorAll('.card-grid img')].every(i=>i.complete&&i.naturalWidth>0))
  for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844})
   for(const card of await page.locator('.card-grid .cc-card').all()){
    const rule=await card.locator('.card-rule').boundingBox(),face=await card.boundingBox(),stats=await card.locator('.stat.attack').count()?await card.locator('.stat.attack').boundingBox():null
    assert(rule.y>=face.y,'Early card description clips at top')
    if(stats)assert(rule.y+rule.height<=stats.y+1,'Early card description overlaps stats')
   }
  }
  await page.getByLabel('Назад').click()
 }
 await page.setViewportSize({width:360,height:800})
 await page.getByLabel('Назад').click()
 await click('Настройки')
 const hints=page.getByRole('switch',{name:/Подсказки/})
 await hints.uncheck();assert(!(await hints.isChecked()));await hints.check()
 assert.equal(await page.locator('.arena-choice').count(),6)
 await page.getByRole('button',{name:'Ледяной предел'}).click()
 assert.equal(await page.getByRole('button',{name:'Ледяной предел'}).getAttribute('aria-pressed'),'true')
 await page.getByLabel('Назад').click()
 await page.getByRole('button',{name:/Кампания/}).click()
 await page.getByRole('button',{name:'Тренировка',exact:true}).click()
 await click('Начать бой');await keepOpening(page)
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
 await page.getByLabel('Враг 1').click()
 const canvas=page.locator('.effects-canvas')
 await page.waitForFunction(()=>{const c=document.querySelector('.effects-canvas');return c?.dataset.running==='true'&&c.width>1&&c.height>1})
 assert(await canvas.evaluate(c=>c.width*c.height<=900000))
 await idle()
 assert(await page.getByLabel('Ваш отряд 8').locator('.unit-token').count())
 assert(await page.getByLabel('Враг 1').locator('.frozen').count())
 await click('Конец хода');await idle()
 const enemyHero=page.getByLabel('Герой ордена')
 await drag(page.getByLabel('Ваш отряд 8'),enemyHero);await idle()
 assert.equal(await enemyHero.locator('.hero-hp').textContent(),'22')
 await page.waitForFunction(()=>{const c=document.querySelector('.effects-canvas');return c?.dataset.running==='false'&&c.width===1&&c.height===1})
 await page.getByLabel('История боя').click()
 await page.getByText(/Лисёнок инея атакует/).waitFor()
 await page.getByLabel('Закрыть').click()
 // Test the worst-case geometry with all 16 slots occupied, including armor and status icons.
 // This is a local DOM-only layout test: it does not inject cards into the actual battle state.
 await page.locator('.board-slot').evaluateAll(nodes=>{
  const source=nodes.find(el=>el.querySelector('.unit-token')).querySelector('.unit-token')
  nodes.forEach(el=>{
   const token=source.cloneNode(true)
   token.querySelectorAll('.token-armor,.guard-mark,.frozen-mark,.poison-mark').forEach(el=>el.remove())
   token.insertAdjacentHTML('beforeend','<span class="token-armor">2</span><span class="guard-mark">⛨</span><span class="frozen-mark">❄</span><span class="poison-mark">5</span>')
   el.replaceChildren(token)
  })
 })
 for(const [width,height] of [[320,568],[390,844],[412,650],[430,932],[360,800]]){
  await page.setViewportSize({width,height})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  const geom=await page.evaluate(()=>{
   const rect=el=>el.getBoundingClientRect().toJSON()
   return {field:rect(document.querySelector('.battle-board')),shell:rect(document.querySelector('.battle-shell')),hand:rect(document.querySelector('.hand')),heroes:[...document.querySelectorAll('.hero-portrait')].map(rect),slots:[...document.querySelectorAll('.board-slot')].map(rect),tokens:[...document.querySelectorAll('.unit-token')].map(rect),badges:[...document.querySelectorAll('.token-stat,.token-armor,.guard-mark,.frozen-mark,.poison-mark')].map(rect)}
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
  touch.setDefaultTimeout(20000)
  touch.setDefaultNavigationTimeout(30000)
  await touch.goto(page.url())
  await touch.getByRole('button',{name:/Кампания/}).tap()
  await touch.getByRole('button',{name:'Тренировка',exact:true}).tap()
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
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
  await touch.getByLabel('В меню').tap()
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
  assert.equal(await touch.locator('.unit-token').count(),0)
  assert.equal(await touch.locator('.effects-canvas').getAttribute('data-running'),'false')
  await touch.getByLabel('В меню').tap()
  await touch.getByLabel('Назад').tap()
  await touch.getByText('Настройки',{exact:true}).tap()
  const animation=touch.getByRole('switch',{name:/Анимации/})
  await animation.uncheck()
  await touch.getByLabel('Назад').tap()
  await touch.getByRole('button',{name:/Кампания/}).tap()
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  assert.equal(await touch.locator('.effects-canvas').getAttribute('data-running'),'false')
  assert.equal(await touch.locator('.unit-token').count(),1)
  // V0.4: both closed weapon slots, hero power inspection, touch-drag, reset and scripted heal.
  assert.equal(await touch.locator('.weapon-tool.sealed').count(),2)
  const fire=touch.getByRole('button',{name:'Огненный выстрел · 2 маны'})
  const priest=touch.getByRole('button',{name:'Свет исцеления · 2 маны'})
  await priest.tap()
  await touch.getByRole('dialog').getByText('Свет исцеления',{exact:true}).waitFor()
  await touch.getByLabel('Закрыть').tap()
  const start=center(await fire.boundingBox())
  const finish=center(await touch.getByLabel('Герой ордена').boundingBox())
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]})
  for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(finish.x-start.x)*i/12,y:start.y+(finish.y-start.y)*i/12}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await touch.waitForFunction(()=>document.querySelector('[data-zone="hero-1"] .hero-hp')?.textContent==='23')
  assert(await fire.evaluate(el=>el.classList.contains('spent')))
  await fire.tap()
  await touch.getByRole('dialog').getByText('Огненный выстрел',{exact:true}).waitFor()
  await touch.getByLabel('Закрыть').tap()
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  assert.equal(await touch.locator('[data-zone="hero-1"] .hero-hp').textContent(),'24')
  assert(!await fire.evaluate(el=>el.classList.contains('spent')))
  assert(await priest.evaluate(el=>el.classList.contains('spent')))
  await touch.getByLabel('История боя').tap()
  await touch.getByText(/Орден: Свет исцеления/).waitFor()
  await touch.getByLabel('Закрыть').tap()
  for(const [width,height] of [[320,568],[360,800],[390,844],[412,650],[430,932]]){
   await touch.setViewportSize({width,height})
   const rects=await touch.locator('.fighter').evaluateAll(rows=>rows.map(el=>['.hero-mana','.weapon-tool','.hero-portrait','.power-tool',el.classList.contains('enemy-fighter')?'.fighter-name':'.end-turn'].map(s=>el.querySelector(s).getBoundingClientRect().toJSON())))
   for(const row of rects){
    for(let i=1;i<row.length;i++)assert(row[i-1].right<=row[i].left+.6,'Hero HUD overlap')
    assert(Math.abs((row[2].left+row[2].right)/2-width/2)<1,'Hero not centered')
   }
  }
  // V0.5: choose an archetype and use a real weapon, then a targetless nature spell.
  await touch.setViewportSize({width:390,height:844})
  await touch.getByLabel('В меню').tap()
  await touch.getByLabel('Набор боя').selectOption('ssr09')
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  await touch.getByRole('button',{name:'Коралловый клинок',exact:true}).tap()
  await touch.getByText('Разыграть',{exact:true}).tap()
  const weapon=touch.getByRole('button',{name:/Коралловый клинок · 2 атака · 2 прочность/})
  await weapon.waitFor()
  await weapon.tap();await touch.getByLabel('Герой ордена').tap()
  assert.equal(await touch.locator('[data-zone="hero-1"] .hero-hp').textContent(),'22')
  await touch.getByRole('button',{name:/Коралловый клинок · 2 атака · 1 прочность/}).waitFor()
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  await touch.getByLabel('Ваш герой').tap();await touch.getByLabel('Герой ордена').tap()
  assert.equal(await touch.locator('.weapon-tool.sealed').count(),2)
  await touch.getByLabel('В меню').tap()
  // V0.7: arm a real secret, check its private status and trigger it in a scripted fight.
  await touch.getByLabel('Набор боя').selectOption('ssr34')
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  await touch.getByRole('button',{name:'Скрытая петля',exact:true}).tap()
  await touch.getByText('Разыграть',{exact:true}).tap()
  await touch.getByLabel('Ваши секреты и статусы').tap()
  await touch.getByRole('dialog').getByText('Скрытая петля',{exact:true}).waitFor()
  await touch.getByLabel('Закрыть').tap()
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  assert.equal(await touch.locator('[data-zone="hero-0"] .hero-hp').textContent(),'24')
  await touch.getByLabel('История боя').tap()
  await touch.getByText(/Секрет игрока раскрыт: Скрытая петля/).waitFor()
  await touch.getByLabel('Закрыть').tap()
  await touch.getByLabel('В меню').tap()
  await touch.getByLabel('Набор боя').selectOption('ssr26')
  assert(await touch.getByLabel('Колода без повторов').isChecked())
  await touch.getByLabel('Сражение').selectOption('ambush')
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
  await touch.getByLabel('Ваши секреты и статусы').tap()
  await touch.getByText('◇ Исходная колода без повторов',{exact:true}).waitFor()
  await touch.getByLabel('Закрыть').tap()
  await touch.getByRole('button',{name:'Золотой настой',exact:true}).tap()
  await touch.getByText('Разыграть',{exact:true}).tap()
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  await touch.getByLabel('Статусы ордена').tap()
  await touch.getByText('Секреты · 1 / 3',{exact:true}).waitFor()
  await touch.getByText('Содержание скрыто до срабатывания.',{exact:true}).waitFor()
  assert.equal(await touch.getByRole('dialog').getByText('Скрытая петля',{exact:true}).count(),0)
  await touch.getByLabel('Закрыть').tap()
  await touch.getByLabel('В меню').tap()
  await touch.getByLabel('Сражение').selectOption('acolytes')
  await v12Mobile(touch)
  // V0.8: singleton pair uses both sets; the bonus and armor are real game state.
  await touch.getByLabel('Набор боя').selectOption('ssr20')
  assert(await touch.getByLabel('Колода без повторов').isChecked())
  await touch.getByLabel('Парная героиня').check()
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
  await touch.getByRole('button',{name:'Линза анализа',exact:true}).tap()
  await touch.getByText('Разыграть',{exact:true}).tap()
  assert.equal(await touch.locator('[data-zone="hero-0"] .hero-armor').textContent(),'2')
  await touch.getByText('Конец хода',{exact:true}).tap()
  await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  await touch.getByRole('button',{name:'Золотой настой',exact:true}).waitFor()
  await touch.getByLabel('В меню').tap()
  await touch.getByLabel('Набор боя').selectOption('ssr33')
  assert(!await touch.getByLabel('Парная героиня').isChecked())
  assert(!await touch.getByLabel('Колода без повторов').isChecked())
  await touch.getByLabel('Парная героиня').check()
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
  await touch.getByRole('button',{name:'Железный обет',exact:true}).tap()
  await touch.getByText('Разыграть',{exact:true}).tap()
  assert.equal(await touch.locator('[data-zone="hero-0"] .hero-armor').textContent(),'3')
  await touch.getByLabel('В меню').tap()
  await touch.getByLabel('Набор боя').selectOption('ssr23')
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
  const seed=touch.getByRole('button',{name:'Семя жизни',exact:true})
  const seedDrag=center(await seed.boundingBox()),seedDest=center(await touch.getByLabel('Ваш отряд 1').boundingBox())
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[seedDrag]})
  for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:seedDrag.x+(seedDest.x-seedDrag.x)*i/12,y:seedDrag.y+(seedDest.y-seedDrag.y)*i/12}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await touch.getByLabel('Ваш отряд 1').locator('.unit-token').waitFor()
  assert.equal(await touch.locator('.player-fighter .hero-mana').textContent(),'◆ 0/1')
  // Finish an actual training fight with animations off, then with animations on.
  for(let i=0;i<8&&!await touch.locator('.result-modal').count();i++){
   await touch.getByText('Конец хода',{exact:true}).tap()
   await touch.locator('.battle-shell[aria-busy=false]').waitFor()
  }
  await touch.getByText('Поражение',{exact:true}).waitFor()
  assert.equal(await touch.locator('.effects-canvas').getAttribute('data-running'),'false')
  await touch.locator('.result-modal').getByText('В меню',{exact:true}).tap()
  await touch.getByLabel('Назад').tap()
  await touch.getByText('Настройки',{exact:true}).tap()
  await animation.check()
  await touch.getByLabel('Назад').tap()
  await touch.getByRole('button',{name:/Кампания/}).tap()
  await touch.getByLabel('Набор боя').selectOption('')
  await touch.getByText('Начать бой',{exact:true}).tap();await keepOpening(touch)
  for(let i=0;i<8;i++){
   await touch.getByText('Конец хода',{exact:true}).tap()
   await touch.waitForFunction(()=>document.querySelector('.hero-portrait.fallen')||document.querySelector('.battle-shell[aria-busy=false]'),null,{timeout:12000})
   if(await touch.locator('.hero-portrait.fallen').count())break
  }
  assert.equal(await touch.locator('.hero-portrait.fallen').getAttribute('data-zone'),'hero-0')
  assert.equal(await touch.locator('.hero-portrait.victorious').getAttribute('data-zone'),'hero-1')
  assert.equal(await touch.locator('.result-modal').count(),0,'Result covers the fatal animation')
  assert.equal(await touch.locator('.effects-canvas').getAttribute('data-running'),'true')
  if(process.env.CARDS_FINALE_CAPTURE){
   await touch.waitForTimeout(430);await touch.screenshot({path:process.env.CARDS_FINALE_CAPTURE+'-shards.png'})
   await touch.waitForTimeout(600);await touch.screenshot({path:process.env.CARDS_FINALE_CAPTURE+'-victory.png'})
  }
  await touch.getByText('Поражение',{exact:true}).waitFor()
  await touch.waitForFunction(()=>{const c=document.querySelector('.effects-canvas');return c?.dataset.running==='false'&&c.width===1&&c.height===1})
  await touch.getByText('Сыграть снова',{exact:true}).tap();await keepOpening(touch)
  assert.equal(await touch.locator('.hero-portrait.fallen,.hero-portrait.victorious').count(),0)
  assert.equal(await touch.locator('[data-zone="hero-0"] .hero-hp').textContent(),'24')

 }finally{await touchContext.close()}
 await campaignMobile({page})
 await deckMobile({page})
 await openingMobile({page})
 await earlyMobile({page})
 await newArchetypesMobile({page})
 await v16Mobile({page})
 await v17Mobile({page})
 await v20Mobile({page})
 await v21Mobile({page})
 await v22Mobile({page})
 await v23Mobile({page})
 await v24Mobile({page})
 await v25Mobile({page})
 await v26Mobile({page})
 await v27Mobile({page})
 await v28Mobile({page})
 await v29Mobile({page})
 await v30Mobile({page})
}
