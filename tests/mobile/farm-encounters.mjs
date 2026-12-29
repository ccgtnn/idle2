import assert from 'node:assert/strict'

// A separate page uses a virtual browser clock; gameplay still advances through its ordinary tick.
export default async function encounters(page){
 const context=await page.context().browser().newContext({viewport:page.viewportSize()??undefined,hasTouch:true})
 const probe=await context.newPage()
 const errors=[]
 probe.on('pageerror',e=>errors.push(e.message))
 try{
  await probe.clock.install()
  await probe.goto(page.url())
  const button=name=>probe.getByRole('button',{name,exact:true})
  await button('Склад').click()
  await probe.clock.runFor(24200)
  const entry=button('Событие фермы')
  assert(await entry.isVisible())
  await entry.click()
  const dialog=probe.locator('article.encounter')
  assert.match(await dialog.innerText(),/Лесной торговец/)
  assert.equal(await dialog.locator('.encounter-choices button').count(),2)
  const clock=probe.locator('.clock')
  const start=await clock.innerText()
  await probe.clock.runFor(1100)
  assert.notEqual(await clock.innerText(),start)
  await button('Пауза').click()
  const stopped=await clock.innerText()
  await probe.clock.runFor(2100)
  assert.equal(await clock.innerText(),stopped)
  await button('Продолжить').click()
  assert(await dialog.isVisible())
  assert(await dialog.locator('button').evaluateAll(nodes=>nodes.every(el=>el.clientHeight>=42)))
  const box=await dialog.boundingBox(),view=probe.viewportSize()
  assert(box&&box.x>=0&&box.x+box.width<=view.width&&box.y>=0&&box.y+box.height<=view.height)
  // Close leaves the opportunity open; reopen and accept one purchase.
  await button('Закрыть').click()
  assert(await entry.isVisible())
  await entry.click()
  await dialog.locator('.encounter-choices button').first().click()
  assert.equal(await dialog.count(),0)
  assert.equal(await entry.count(),0)
  assert.equal(await probe.locator('main>header span').first().innerText(),'42')
  await button('Склад').click()
  assert.match(await probe.locator('article.store').innerText(),/Пшеница × 3/)
  assert.deepEqual(errors,[])
 }finally{await context.close()}
}
