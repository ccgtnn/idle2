import assert from 'node:assert/strict'
import {keepOpening} from './cards-opening.mjs'
export default async function v17Mobile({page}){
 const context=await page.context().browser().newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 try{
  const p=await context.newPage();p.setDefaultTimeout(10000)
  const button=t=>p.getByRole('button',{name:t,exact:true})
  const tap=t=>p.getByText(t,{exact:true}).tap()
  const target=t=>p.getByLabel(t,{exact:true}).tap()
  const idle=()=>p.locator('.battle-shell[aria-busy=false]').waitFor()
  const end=async()=>{await tap('Конец хода');await idle()}
  const start=async id=>{await p.getByLabel('Набор боя').selectOption(id);await tap('Начать бой');await keepOpening(p);await idle()}
  const exit=()=>p.getByLabel('В меню').tap()
  const play=async(name,...dests)=>{await button(name).first().tap();if(dests.length)for(const dest of dests)await target(dest);else await tap('Разыграть');await idle()}
  const unit=slot=>p.getByLabel('Ваш отряд '+slot,{exact:true}).locator('.unit-token')
  const mana=()=>p.locator('[data-zone="mana-0"]').textContent()
  await p.goto(page.url())
  await tap('Настройки');await p.getByRole('switch',{name:/Анимации/}).uncheck();await target('Назад')
  await p.getByRole('button',{name:/Кампания/}).tap();await tap('Тренировка')
  // Actual suppression changes the attack and health values on the original token.
  await start('ssr17');await end();await play('Весы равновесия','Враг 1')
  const enemy=p.getByLabel('Враг 1',{exact:true}).locator('.unit-token')
  assert.equal(await enemy.locator('.token-stat.attack').textContent(),'0')
  assert.equal(await enemy.locator('.token-stat.health').textContent(),'1')
  await exit()
  // A ward persists while idle and vanishes after the next nonzero retaliation.
  await start('ssr21');await end();await play('Нефритовая травница','Ваш отряд 1')
  assert.equal(await unit(1).getByLabel('Оберег',{exact:true}).count(),1)
  if(process.env.CARDS_V17_CAPTURE)await p.screenshot({path:process.env.CARDS_V17_CAPTURE+'-ward.png'})
  await end();await target('Ваш отряд 1');await target('Враг 1');await idle()
  assert.equal(await unit(1).getByLabel('Оберег',{exact:true}).count(),0)
  assert.equal(await unit(1).locator('.token-stat.health').textContent(),'2')
  await exit()
  await start('ssr28');await play('Жемчужный дух')
  assert.equal(await unit(1).getByLabel('Оберег',{exact:true}).count(),1)
  await exit()
  // Real hand cards refund only spent mana, not the turn maximum.
  await start('ssr19');await play('Флакон маны');assert.match(await mana(),/1\/1/)
  await end();await play('Фея цветения','Ваш отряд 1');assert.match(await mana(),/1\/2/)
  await play('Флакон маны');assert.match(await mana(),/2\/2/)
  await exit()
  await start('ssr50');await play('Кристалл маны');assert.match(await mana(),/1\/1/)
  await end();await play('Сумеречная стражница','Ваш отряд 1');assert.match(await mana(),/1\/2/)
 }finally{await context.close()}
}
