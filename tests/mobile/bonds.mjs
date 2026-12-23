export default async({click,see,page})=>{
 await click('Обещаю. Буду до заката.');await click('Пропустить вечер')
 await click('Прости. Я должен был предупредить.');await click('Встретиться ещё раз')
 await see('Я помню твои слова. Сегодня мне легче. Давай начнём с чашки чая?')
 await click('Память');await see('Обещание нарушено')
 const pair=page.getByLabel('Линия отношений')
 await pair.selectOption('pair');await see('Без обещания')
 await click('Развитие');await click('Сдержано ↗')
 await click('Остаться рядом');await click('Встретиться ещё раз');await click('Я люблю тебя.')
 await see('♥ Любовь')
 await pair.selectOption('cel');await click('Память');await see('Обещание нарушено')
}
