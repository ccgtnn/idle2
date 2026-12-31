import assert from 'node:assert/strict'
import {keepOpening} from './cards-opening.mjs'
export default async function v16Mobile({page}){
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
  await p.goto(page.url())
  await tap('Настройки');await p.getByRole('switch',{name:/Анимации/}).uncheck();await target('Назад')
  await p.getByRole('button',{name:/Кампания/}).tap();await tap('Тренировка')
  // Mechanics use the same eight real board slots and are not just card text.
  await start('ssr12')
  await play('Медный помощник');assert.equal(await unit(1).count(),1)
  await end();await play('Шестерёнчатый слуга','Ваш отряд 2')
  assert.equal(await p.locator('[data-zone^="unit-0-"] .unit-token').count(),3)
  await exit()
  await start('ssr14');await play('Магический компас')
  await end()
  await play('Штурман Одетты','Ваш отряд 2','Ваш отряд 1')
  assert.equal(await unit(1).count(),0);assert.equal(await unit(2).count(),1);assert.equal(await unit(5).count(),1)
  assert.equal(await unit(5).locator('.token-stat.attack').textContent(),'2')
  if(process.env.CARDS_V16_CAPTURE)await p.screenshot({path:process.env.CARDS_V16_CAPTURE+'-move.png'})
  await exit()
  await start('ssr31');await end()
  await play('Дозорная сна','Ваш отряд 1')
  await end()
  assert.equal(await unit(1).locator('.token-stat.attack').textContent(),'3')
  await exit()
  await start('ssr08');await end();await end()
  await play('Узел охотницы','Враг 1')
  await play('Следопытка Бриды','Ваш отряд 1','Враг 1')
  assert.equal(await p.getByLabel('Враг 1',{exact:true}).locator('.unit-token').count(),0)
 }finally{await context.close()}
}
