import assert from 'node:assert/strict'
import {keepOpening} from './cards-opening.mjs'
// All four archetypes are exercised through real gestures on a mobile viewport.
export default async function v12Mobile(touch){
 const button=t=>touch.getByRole('button',{name:t,exact:true})
 const tap=t=>touch.getByText(t,{exact:true}).tap()
 const idle=()=>touch.locator('.battle-shell[aria-busy=false]').waitFor()
 const start=async(id)=>{
  await touch.getByLabel('Набор боя').selectOption(id)
  await tap('Начать бой');await keepOpening(touch);await idle()
 }
 const exit=()=>touch.getByLabel('В меню').tap()
 const end=async()=>{await tap('Конец хода');await idle()}
 const log=async(pattern)=>{
  await touch.getByLabel('История боя').tap()
  await touch.getByText(pattern).waitFor();await touch.getByLabel('Закрыть').tap()
 }
 await start('ssr07');await end()
 await button('Капля яда').tap();await touch.getByLabel('Враг 1').tap();await idle()
 assert.equal(await touch.getByLabel('Враг 1').locator('.poison-mark').textContent(),'2')
 await end();await log(/срабатывает яд 2/);await exit()
 await start('ssr18')
 await button('Каменный идол').tap();await touch.getByLabel('Ваш отряд 1').tap();await idle()
 assert.equal(await touch.getByLabel('Ваш отряд 1').locator('.token-stat.attack').textContent(),'0')
 assert.equal(await touch.getByLabel('Ваш отряд 1').locator('.token-stat.health').textContent(),'3')
 await exit()
 await start('ssr06')
 await button('Знамя вожака').tap();await tap('Разыграть');await idle()
 assert.equal(await touch.locator('.hand .cc-card.enhanced').count(),1)
 await exit()
 await start('ssr39')
 await button('Нить связи').tap();await tap('Разыграть');await idle()
 await touch.getByLabel('Ваш отряд 1').locator('.unit-token').waitFor()
 await end()
 await button('Узел жертвы').tap();await touch.getByLabel('Ваш отряд 1').tap();await idle()
 assert.equal(await touch.getByLabel('Ваш отряд 1').locator('.unit-token').count(),0)
 await log(/Вы: жертва — Связанный дух/);await exit()
}
