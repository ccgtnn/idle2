import assert from 'node:assert/strict'
export default async function({page,click}){
 const button=name=>page.getByRole('button',{name,exact:true})
 await button('Яйца').click()
 await button('Повозка').click()
 await button('+').click()
 await click('Отправить 1 / 4 · 10 мон.')
 await button('Пауза').click()
 await button('Развитие').click()
 await page.getByText('Запас воды 6 → 9 → 12',{exact:false}).first().waitFor()
 await button('Закрыть').click()
 await button('Мельница').click()
 assert.match(await page.locator('article').innerText(),/Мука/)
 await button('Закрыть').click()
}
