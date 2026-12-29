import assert from 'node:assert/strict'
export async function relicFlow(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 page.setDefaultTimeout(8000)
 const tap=name=>page.getByRole('button',{name,exact:true}).click()
 const card=page.locator('.personal')
 const portrait=async()=>{
  await tap('Героини')
  await page.locator('.cards button[data-hero=ssr01]').click()
 }
 try{
  await page.addInitScript(()=>{
   const random=crypto.getRandomValues.bind(crypto)
   crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(66):random(a)
   Date.now=()=>1797997320000+(Number(sessionStorage.getItem('day')||0)-3)*86400000
  })
  await page.goto(base)
  await tap('Уведомления');await tap('Забрать подарок')
  await tap('Призвать ×10')
  await tap('Подтвердить')
  await page.getByText('Получено · 10',{exact:true}).waitFor()
  await tap('Закрыть');await tap('Назад')
  await portrait();await tap('Экипировка')
  await card.getByText('Откроется на ур. 20',{exact:true}).waitFor()
  assert.equal(await card.getByRole('button').count(),0)
  assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  // The usual Pip-Boy reward is enough for one breakthrough after four days.
  await tap('Закрыть')
  for(let d=0;d<4;d++){
   if(d){await page.evaluate(d=>sessionStorage.setItem('day',String(d)),d);await page.reload()}
   await tap('Pip-Boy')
   await page.getByLabel('Силовая').check()
   await page.getByText('Сохранено на устройстве',{exact:true}).waitFor()
   await tap('‹ Поляна')
  }
  await page.reload()
  await portrait()
  await tap('×10')
  await tap('Повысить до ур. 10')
  await page.getByText('Получен уровень 10',{exact:true}).waitFor()
  await tap('Совершить прорыв')
  await page.getByText(/Прорыв выполнен/).waitFor()
  await tap('×10')
  await tap('Повысить до ур. 20')
  await page.getByText('Получен уровень 20',{exact:true}).waitFor()
  await tap('Экипировка');await tap('Пробудить бесплатно')
  await card.getByText('Пробуждён · надет',{exact:true}).waitFor()
  await tap('Навыки')
  await page.locator('.relic-effect').getByText('Тетива сумерек',{exact:true}).waitFor()
  await tap('Экипировка');await tap('Снять артефакт')
  await card.getByText('Хранится',{exact:true}).waitFor()
  await page.reload();await portrait();await tap('Экипировка')
  await tap('Надеть артефакт')
  await card.getByText('Пробуждён · надет',{exact:true}).waitFor()
  for(const width of [320,390,480]){
   await page.setViewportSize({width,height:740})
   assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
 }finally{await page.close()}
}
