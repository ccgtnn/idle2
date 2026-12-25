export default async function({page,click}){
 await page.locator('.base').first().waitFor()
 await page.getByLabel('Позиция 1',{exact:true}).click()
 await page.locator('.pick').first().click()
 await page.locator(".coverage").waitFor()
 await page.locator(".buy").click()
 await click('В бой ▶')
 await page.locator('.bug').first().waitFor()
 await page.getByLabel('Пауза').click()
 await click('Начать заново')
 await page.getByText('Нажми + и поставь защитницу').waitFor()
}
