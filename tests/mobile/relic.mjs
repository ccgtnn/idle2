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
   Date.now=()=>1797997320000
  })
  await page.goto(base)
  await tap('Уведомления');await tap('Забрать подарок')
  await tap('Призвать ×10')
  await tap('Подтвердить')
  await page.getByText('Получено · 10',{exact:true}).waitFor()
  await tap('Закрыть');await tap('Назад')
  await portrait();await tap('Экипировка')
  await card.getByText('Откроется на 5★',{exact:true}).waitFor()
  assert.equal(await card.getByRole('button').count(),0)
  assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  // Isolated UI fixture. The real summon and backup path is covered in relic.test.ts.
  await page.evaluate(()=>new Promise((resolve,reject)=>{
   const request=indexedDB.open('idle2.game.v2')
   request.onerror=()=>reject(request.error)
   request.onsuccess=()=>{
    const db=request.result,tx=db.transaction('records','readwrite'),store=tx.objectStore('records')
    tx.oncomplete=()=>{db.close();resolve()}
    tx.onabort=()=>reject(tx.error)
    const read=store.get('current')
    read.onsuccess=()=>{
     const state=read.result
     state.party.book.ssr01.stars=5
     store.put(state,'current')
    }
   }
  }))
  await page.reload();await portrait()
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
