export default async function garden({page,see}){
 await see('Сад Фелларии')
 await page.getByRole('button',{name:'Алхимия',exact:true}).click()
 await page.getByRole('button',{name:'Растения',exact:true}).click()
 await page.getByRole('button',{name:'Субстрат',exact:true}).click()
 await page.locator('.compost button:enabled').first().waitFor()
}
