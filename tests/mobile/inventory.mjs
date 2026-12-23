export default async({click,see,page})=>{
 await see("Случайная героиня SSR. В опыте выдаётся тестовая копия.")
 await click('Макс.');await click('Открыть');await click('Точно ×3?')
 await see('Получено · Копия SSR ×3')
 await click('Прочее')
 await page.getByRole('button',{name:'Подарок',exact:true}).click()
 await click('Открыть');await click('Сундуки')
 await page.getByRole('button',{name:'Сундук ресурсов',exact:true}).click()
 await see('Редкий · 13 шт.')
 await page.getByRole("button",{name:"Дорожный сундук",exact:true}).click()
 await click("Открыть");await see("+100");await see("Получено · Золото ×100")
}
