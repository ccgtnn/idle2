import assert from 'node:assert/strict'

const saved = page=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('idle2.game.v2')
  req.onsuccess=()=>{
    const db=req.result, read=db.transaction('records').objectStore('records').getAll()
    read.onsuccess=()=>{db.close();resolve(read.result)}
    read.onerror=()=>reject(read.error)
  }
  req.onerror=()=>reject(req.error)
}))

export async function practice(page) {
  const button=(root,name)=>root.getByRole('button',{name,exact:true})
  const panel=page.locator('.expedition')
  const arena=page.getByRole('dialog',{name:'Арена Фелларии'})
  const before=await saved(page)
  await button(page.locator('.vault'),'Закрыть').click()
  await button(page,'Поход').click()
  await panel.locator('.slot').getByText(/Ур. 2/).waitFor()
  assert.equal(await panel.locator('.slot img').count(),1)
  assert.equal(await panel.locator('.roster button').count(),1)
  const original=await panel.locator('.slot').evaluateAll(nodes=>nodes.findIndex(n=>n.querySelector('img')))
  const target=original===4?0:4
  await panel.locator('.slot').nth(original).click()
  await panel.locator('.slot').nth(target).click()
  await panel.locator('.slot').nth(target).locator('img').waitFor()
  await page.reload()
  await button(page,'Поход').click()
  await panel.locator('.slot').nth(target).locator('img').waitFor()
  assert(await panel.locator('.scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await button(panel,'В бой').click()
  await button(arena,'Пауза').click()
  assert(await button(arena,'×4 Акт I').isDisabled())
  assert.equal(await arena.locator('[data-unit]').count(),2)
  await arena.locator('[data-unit="'+target+'"]').waitFor()
  await button(arena,'Итог »').click()
  await button(arena,'Вклад за бой').click()
  const report=await panel.locator('.results').allTextContents()
  assert.equal(report.length,2)
  await button(panel,'Повтор').click()
  await button(arena,'Итог »').click()
  await button(arena,'Вклад за бой').click()
  assert.deepEqual(await panel.locator('.results').allTextContents(),report)
  await button(panel,'К отряду').click()
  await panel.locator('.slot').nth(target).click()
  await button(panel,'Убрать').click()
  assert(await button(panel,'В бой').isDisabled())
  await button(panel,'Автосбор').click()
  assert(await button(panel,'В бой').isEnabled())
  await button(panel,'Коллекция').click()
  await page.locator('.vault .lineup').waitFor()
  assert.deepEqual(await saved(page),before)
}
