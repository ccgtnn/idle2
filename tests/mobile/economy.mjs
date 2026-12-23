import assert from 'node:assert/strict'
export default async function({page,click,see}){
 await page.setViewportSize({width:360,height:604})
 await see('Лесопилка')
 const total=async n=>assert.equal((await page.locator('[data-total]').innerText()).replace(/\s/g,''),String(n))
 await total(260)
 await click('Нет');await total(240);await see('Не хватает 60')
 await click('3');await click('30 дней');await total(8100)
 await click('Развитие')
 for(let i=1;i<=5;i++){
  await click(String(i))
  await see('УРОВЕНЬ '+i)
 }
 await see('Достигнут максимальный уровень')
 await click('Прогноз');await click('365 дней');await total(295650)
 await click('Сбросить ↺');await total(260)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360)
 await page.setViewportSize({width:360,height:800})
}
