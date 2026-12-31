import assert from 'node:assert/strict'
import {keepOpening} from './cards-opening.mjs'
export default async function v15Mobile({page}){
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
  const play=async(name,dest)=>{await button(name).first().tap();if(dest)await target(dest);else await tap('Разыграть');await idle()}
  const status=async n=>{await target('Ваши секреты и статусы');await p.getByText('Заклинаний за ход: '+n,{exact:true}).waitFor();await target('Закрыть')}
  await p.goto(page.url())
  await tap('Настройки');await p.getByRole('switch',{name:/Анимации/}).uncheck();await target('Назад')
  await p.getByRole('button',{name:/Кампания/}).tap();await tap('Тренировка')
  // Actual hero attack: weapon icon updates and allied listener visibly gains attack.
  await start('ssr01')
  await end()
  await play('Дозорная Весты','Ваш отряд 1')
  await end();await play('Лук Весты')
  await p.getByLabel('Лук Весты · 3 атака · 2 прочность',{exact:true}).waitFor()
  await target('Ваш герой')
  // The scripted Order has no provocation before the third enemy turn.
  await target('Герой ордена');await idle()
  await p.getByLabel('Лук Весты · 3 атака · 1 прочность',{exact:true}).waitFor()
  assert.equal(await p.getByLabel('Ваш отряд 1').locator('.token-stat.attack').textContent(),'3')
  await exit()
  await start('ssr03');await play('Крылатый дозор')
  assert.equal(await p.locator('[data-zone^="unit-0-"] .unit-token').count(),2)
  await end()
  await play('Небесная разведчица','Ваш отряд 3')
  assert.equal(await p.locator('[data-zone^="unit-0-"] .unit-token').count(),4)
  await exit()
  await start('ssr13');await play('Эхо ноты');await status(1)
  await end();await status(0)
  await play('Звуковая волна','Враг 1');await status(1)
  await exit()
  await start('ssr22');await end();await end()
  const hp=p.locator('[data-zone="hero-0"] .hero-hp')
  const prev=Number(await hp.textContent())
  assert(prev<24)
  await play('Жемчужина спасения')
  assert.equal(Number(await hp.textContent()),Math.min(24,prev+3))
  if(process.env.CARDS_V15_CAPTURE)await p.screenshot({path:process.env.CARDS_V15_CAPTURE+'-heal.png'})
 }finally{await context.close()}
}
