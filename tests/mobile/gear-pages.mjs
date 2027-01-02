import assert from 'node:assert/strict'

export async function gearPages(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 page.setDefaultTimeout(10000)
 const tap=name=>page.getByRole('button',{name,exact:true}).tap()
 try{
  await page.goto(base)
  await tap('Уведомления')
  await tap('Забрать подарок')
  await tap('Призвать ×1')
  await page.getByText('Получено · 1').waitFor()
  await page.evaluate(async()=>{
   const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('idle2.game.v2')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
   })
   try{
    const tx=db.transaction('records','readwrite')
    const store=tx.objectStore('records'),req=store.get('current')
    req.onsuccess=()=>{
     const state=req.result,at=Date.now()
     const items=Array.from({length:301},(_,i)=>({id:i+1,slot:0,tier:i===299?5:0,level:1,extra:0,set:'blade'}))
     state.forge={level:25,last:items.length,at,mined:at,items}
     state.wallet.ore=100
     store.put(state,'current')
    }
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)})
   }finally{db.close()}
  })
  await page.reload()
  await page.locator('#talk').waitFor()
  const bag=page.locator('.equipment .gear-icon')
  const hidden=await bag.count()
  await tap('Инвентарь')
  await page.locator('.equipment summary').tap()
  await bag.first().waitFor()
  const opened=await bag.count()
  await page.locator('.equipment select').selectOption('20')
  assert.equal(await bag.count(),1)
  assert.match(await page.locator('.equipment').innerText(),/№301/)
  await tap('Ресурсы')
  await tap('Все')
  assert.equal(await bag.count(),0)
  await page.locator('.equipment summary').tap()
  await bag.first().waitFor()
  assert.equal(await bag.count(),15)
  await tap('Закрыть')
  const gear=async()=>{
   await tap('Героини')
   await page.locator('.cards button').first().tap()
   await tap('Экипировка')
  }
  await gear()
  const buttons=page.locator('.gear .options button')
  const selected=page.locator('.gear .options [aria-pressed=true]')
  const counts=[hidden,opened,await bag.count(),await buttons.count()]
  assert.deepEqual(counts,[0,15,0,15])
  const pager=page.locator('.gear .pages')
  assert.ok(await pager.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await pager.locator('select').selectOption('20')
  assert.equal(await buttons.count(),1)
  assert.match(await selected.innerText(),/№301/)
  await tap('Надеть')
  await selected.locator('b').waitFor()
  await page.reload()
  await gear()
  assert.match(await selected.innerText(),/№301/)
  await page.locator('.gear .detail button').filter({hasText:'Улучшить'}).tap()
  await page.locator('.gear .hint').getByText('Улучшение').waitFor()
  assert.equal(await pager.locator('select').inputValue(),'0')
  assert.match(await selected.innerText(),/ур. 2 · №301/)
  await tap('Следующая страница')
  await tap('Автоподбор из свободных вещей')
  await selected.locator('b').waitFor()
  assert.match(await selected.innerText(),/№300/)
 }finally{await page.close()}
}
