import assert from 'node:assert/strict'

// Two normal ten-pulls with a reproducible SR/R squad. No diary or save injection.
export async function chaptersFlow(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(8000)
 const panel=page.locator('.expedition')
 const button=name=>page.getByRole('button',{name,exact:true})
 const tap=name=>button(name).tap()
 const fit=()=>panel.locator('.scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1)
 try{
  await page.addInitScript(()=>{
   const random=crypto.getRandomValues.bind(crypto)
   crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(4055616904):random(a)
  })
  await page.goto(base)
  await tap('Уведомления')
  await tap('Забрать подарок')
  for(let i=0;i<2;i++){
   await tap('Призвать ×10')
   await tap('Подтвердить')
   await page.getByText('Получено · 10').waitFor()
   await tap('Вернуться к алтарю')
  }
  await tap('Закрыть')
  await tap('Назад')
  await tap('Поход')
  await tap('Карта')
  assert.ok(await button('Глава 2 · закрыта').isDisabled())
  assert.ok(await button('Журнал').isDisabled())
  assert.ok(await fit())
  await tap('Назад')
  for(let i=0;i<5;i++){
   await panel.locator('.unit').nth(i).tap()
   await tap('Усилить')
   await tap('Макс')
   await tap('Повысить до ур. 10')
   await panel.getByText('Получен уровень 10').waitFor()
   await tap('Закрыть')
   await tap('Готово')
  }
  for(let n=1;n<=40;n++){
   if(n===21){
    await panel.getByText('Старая арка').waitFor()
    await page.reload()
    await tap('Поход')
    await panel.getByText('Старая арка').waitFor()
    assert.equal(await panel.locator('.trail i').count(),20)
    assert.equal(await panel.locator('.trail .past').count(),0)
    await tap('Карта')
    assert.ok(await button('Этап 2').isDisabled())
    assert.ok(await button('Журнал').isDisabled())
    for(const [width,height] of [[360,707],[390,844],[480,890],[320,568]]){
     await page.setViewportSize({width,height})
     assert.ok(await fit())
    }
    await tap('Глава 1')
    await tap('Журнал')
    await panel.locator('dialog[open] .passage').first().waitFor()
    assert.equal(await panel.locator('dialog[open] .passage').count(),4)
    await panel.getByText(/Одолев Стража шлюза/).last().waitFor()
    await tap('Закрыть журнал')
    await tap('Глава 2')
    await tap('Выбрать этап')
   }
   if(n===25){
    assert.equal(await panel.locator('.prizes [data-item=essence]').count(),1)
    await tap('Карта')
    assert.ok(await button('Журнал').isDisabled())
    await tap('Назад')
   }
   if(n===26){
    await tap('Карта')
    // A chapter with only one unlocked passage needs only one replay payload.
    await page.evaluate(()=>{
     const get=IDBObjectStore.prototype.get
     window.journalReads=0
     IDBObjectStore.prototype.get=function(key){
      if(this.name==='records'&&String(key).startsWith('op/'))window.journalReads++
      return get.call(this,key)
     }
     window.restoreJournalGet=()=>{IDBObjectStore.prototype.get=get}
    })
    await tap('Журнал')
    await panel.locator('dialog[open] .passage').first().waitFor()
    assert.equal(await panel.locator('dialog[open] .passage').count(),1)
    assert.equal(await page.evaluate(()=>window.journalReads),1)
    await tap('Закрыть журнал')
    await tap('Глава 1')
    await tap('Журнал')
    await panel.locator('dialog[open] .passage').nth(3).waitFor()
    assert.equal(await page.evaluate(()=>{window.restoreJournalGet();return window.journalReads}),5)
    await tap('Закрыть журнал')
    await tap('Назад')
   }
   assert.ok(await fit())
   await button('В бой').click()
   if(n===40)assert.ok(await button('×4 Акт I').isDisabled())
   await button('Итог »').click()
   await button('Вклад за бой').click()
   await panel.getByText(/Получено ·/).waitFor()
   assert.equal(await panel.locator('.passage').count(),n%5===0?1:0)
   if(n===5){
    await button('Повтор').click()
    await button('Итог »').click()
    await button('Вклад за бой').click()
    await panel.getByText('Повтор · без награды').first().waitFor()
    assert.equal(await panel.locator('.passage').count(),0)
   }
   if(n%20===0)await panel.getByText('Глава '+n/20+' пройдена').waitFor()
   await button(n===20?'К главе 2':n===40?'К главе 3':'Следующий этап').click()
  }
  await page.reload()
  await tap('Поход')
  await panel.getByText('В долину').waitFor()
  await tap('Карта')
  await tap('Глава 2')
  await tap('Журнал')
  await panel.locator('dialog[open]').getByText(/На карте из насосной/).waitFor()
  assert.equal(await panel.locator('dialog[open] .passage').count(),4)
 }finally{await page.close()}
}
