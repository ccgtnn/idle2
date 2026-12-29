import assert from 'node:assert/strict'
export async function forgeFlow(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 page.setDefaultTimeout(8000)
 const tap=name=>page.getByRole('button',{name,exact:true}).tap()
 const enter=async()=>{
  await tap('Поселение')
  await page.locator('#content .line').filter({hasText:'Кузница'}).tap()
 }
 const back=async()=>{await tap('Назад');await tap('Назад')}
 const check=async sel=>assert.ok(await page.locator(sel).evaluate(d=>d.scrollWidth<=d.clientWidth+1))
 try{
  await page.addInitScript(()=>{Date.now=()=>1797997320000+Number(sessionStorage.getItem('offset')??0)})
  await page.goto(base)
  await tap('Уведомления');await tap('Забрать подарок')
  await tap('Призвать ×1');await page.getByText('Получено · 1').waitFor()
  await tap('Закрыть');await tap('Назад')
  await enter()
  await tap('Открыть бесплатно · 100 руды в подарок')
  await check('#content')
  await tap('Браслет')
  await page.getByText('Скорость атаки +1.5%',{exact:true}).waitFor()
  await tap('Выковать ×1 · 8 с')
  await page.locator('.job').waitFor()
  assert.ok(await page.getByRole('button',{name:'Забрать',exact:true}).isDisabled())
  await page.evaluate(()=>sessionStorage.setItem('offset','5400000'))
  await page.reload();await enter()
  await tap('Забрать')
  await page.getByText(/Заказ получен/).waitFor()
  await tap('Собрать · 30')
  await page.getByText('Добыча руды',{exact:true}).waitFor()
  await check('#content')
  await back()
  await tap('Героини')
  await page.locator('.wardrobe').tap()
  await tap('Браслет')
  await tap('Надеть')
  await page.locator('.gear .options b').waitFor()
  await page.locator('.gear button').filter({hasText:'Улучшить'}).tap()
  await page.locator('.upgrade').getByText('+1.7%',{exact:true}).waitFor()
  await check('.vault')
  await page.reload();await tap('Героини')
  await page.locator('.wardrobe').tap()
  await tap('Браслет')
  await page.locator('.gear .options b').waitFor()
  await tap('Снять')
  await page.locator('.gear .hint').getByText('Снято').waitFor()
  await tap('Закрыть')
  await enter();await tap('Разбор')
  await tap('Разобрать');await tap('Отмена')
  await tap('Разобрать');await tap('Подтвердить')
  await page.getByText('Вещей пока нет').waitFor()
 }finally{await page.close()}
}

export async function forgeLab(browser,sandbox){
 const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(8000)
 const tap=name=>page.getByRole('button',{name,exact:true}).tap()
 try{
  await page.goto(sandbox)
  await tap('Кузница')
  await tap('Открыть бесплатно · 100 руды в подарок')
  await tap('+1 час')
  await tap('Собрать · 20')
  await page.getByText('Добыча руды',{exact:true}).waitFor()
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=320))
 }finally{await page.close()}
}
