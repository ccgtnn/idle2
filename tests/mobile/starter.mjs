import assert from 'node:assert/strict'

export async function starterFlow(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(7000)
 const panel=page.locator('.vault')
 const button=name=>panel.getByRole('button',{name,exact:true})
 const heroes=()=>page.locator('#tabs').getByRole('button',{name:'Героини'}).tap()
 try{
  await page.goto(base)
  await heroes()
  await button('Забрать подарок').waitFor()
  assert.equal(await panel.locator('.starter [data-item]').count(),3)
  assert.ok(await panel.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
  await button('Алтарь').tap()
  await button('Избранный').tap()
  await button('Забрать подарок').tap()
  for(const n of [20,10]){
   await panel.getByText('Билет призыва · '+n,{exact:true}).waitFor()
   await button('Призвать ×10').tap()
   await button('Подтвердить').tap()
   await panel.getByText('Получено · 10').waitFor()
   assert.equal(await panel.locator('.drops button').count(),10)
   await button('Вернуться к алтарю').tap()
  }
  assert.ok(await button('Призвать ×1').isDisabled())
  await page.reload()
  await heroes()
  await panel.getByText(/Коллекция · [1-9]\d* \/ 70/).waitFor()
  assert.equal(await panel.locator('.starter').count(),0)
  await button('История').tap()
  await panel.getByText('Стартовый подарок',{exact:true}).waitFor()
  assert.equal(await panel.locator('article').count(),3)
 }finally{await page.close()}
}
