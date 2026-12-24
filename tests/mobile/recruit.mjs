import assert from 'node:assert/strict'
export async function recruitFlow(browser,base){
 for(const [seed,width,item,action] of [[2372,320,'ticket_normal','Призвать'],[2552,360,'chest_ssr','Открыть']]){
  const page=await browser.newPage({viewport:{width,height:width===320?568:707},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(6000)
  try{
   await page.addInitScript(value=>{
    const random=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(value):random(a)
    Date.now=()=>1797997320000+performance.now()
   },seed)
   await page.goto(base)
   const click=name=>page.getByRole('button',{name,exact:true}).click()
   await click('Pip-Boy')
   await page.getByLabel('Силовая').check()
   await page.getByText('Сохранено на устройстве',{exact:true}).waitFor()
   await click('‹ Поляна')
   await click('Инвентарь')
   const dialog=page.locator('dialog[open]')
   await dialog.locator('.bag [data-item='+item+']').click()
   await dialog.getByText('К алтарю ›').click()
   assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
   await click(action+' ×1')
   if(item==='chest_ssr'){
    await click('Отмена')
    await click(action+' ×1')
    await click('Подтвердить')
   }
   await dialog.getByText('Получено · 1').waitFor()
   if(item==='chest_ssr')assert.match(await dialog.locator('.drops strong').innerText(),/SSR/)
   await dialog.locator('.drops button').click()
   await dialog.getByText('Коллекция · 1 / 5').waitFor()
   assert.equal(await dialog.locator('.cards img').count(),5)
   assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
   // A second locator.tap() would wait for the button to unlock.
   const raise=dialog.locator('.raise')
   await raise.evaluate(b=>b.scrollIntoView({block:'center'}))
   await raise.tap()
   await page.waitForTimeout(120)
   const box=await raise.boundingBox()
   assert.ok(box)
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
   await dialog.getByText('Получен уровень 2',{exact:true}).waitFor()
   assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
   await page.waitForFunction(()=>document.querySelector('.raise:enabled')!==null)
   assert.equal(await dialog.locator('.lineup [role=status]').innerText(),'Получен уровень 2')
   await page.reload()
   await page.locator('#tabs').getByRole('button',{name:'Героини'}).click()
   await dialog.getByText('Коллекция · 1 / 5').waitFor()
   await dialog.getByText(/Ур. 2 \/ 35/).waitFor()
   await dialog.getByRole('button',{name:'История'}).click()
   await dialog.locator('.cost [data-item='+item+']').waitFor()
   await dialog.locator('.cost [data-item=xp]').waitFor()
   assert.equal(await dialog.locator('article').count(),2)
   await click('Прокачка')
   assert.equal(await dialog.locator('article').count(),1)
  }finally{await page.close()}
 }
}
