import assert from 'node:assert/strict'
export default async({page,click,see})=>{
 await see('Ур. 1 / 35')
 await click('Повысить уровень')
 await click('+ Копия → ★')
 await click('Развитие')
 await click('5★')
 await click('До предела')
 await see('Ур. 100 / 100')
 await click('Коллекция')
 await see('Ур. 2 / 50')
 await page.getByRole('button',{name:'Мира'}).click()
 await click('Получить копию')
 await click('Развитие')
 assert.equal(await page.locator('.steps button').count(),3)
 await click('↻ Сбросить')
 await see('Ур. 1 / 35')
}
