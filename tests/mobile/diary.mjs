export default async function({page,click,see}){
 await page.setViewportSize({width:360,height:707})
 const add=label=>page.locator('.tile').filter({hasText:label}).click()
 await add('Сон');await click('Сохранить');await see('8 ч')
 await add('Тренировки');await page.getByPlaceholder('Зарядка').fill('Жим');await click('Сохранить')
 await add('Дела');await page.getByPlaceholder('Прочитать главу').fill('Чтение');await click('Сохранить')
 await see('3 / 3')
 await click('История');await page.getByText('Чтение · Выполнено').click()
 await page.getByRole('checkbox').uncheck();await click('Сохранить');await see('2 / 3')
 await click('Развитие');await click('3 / 3');await see('Все три результата')
 await page.locator('nav').getByText('Сегодня').click();await see('2 / 3')
 await page.setViewportSize({width:360,height:800})
}
