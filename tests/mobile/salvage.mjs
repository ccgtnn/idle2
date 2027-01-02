import assert from 'node:assert/strict'

// Synthetic inventory in its own browser context, without a personal save.
export async function salvagePages(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(8000)
 const tap=name=>page.getByRole('button',{name,exact:true}).tap()
 try{
  await page.goto(base)
  await page.locator('#talk').waitFor()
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
     const items=Array.from({length:31},(_,i)=>({id:i+1,slot:0,tier:i%6,level:1,extra:0,set:'blade'}))
     state.forge={level:25,last:31,at,mined:at,items}
     store.put(state,'current')
    }
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=reject})
   }finally{db.close()}
  })
  async function open(){
   await page.reload()
   await tap('Поселение')
   await page.locator('#content .line').filter({hasText:'Кузница'}).tap()
   await tap('Разбор')
  }
  await open()
  const rows=page.locator('.smithy .job')
  const ids=()=>rows.evaluateAll(list=>list.map(el=>Number(el.innerText.match(/№(\d+)/)[1])))
  assert.equal(await rows.count(),15)
  assert.ok(await page.locator('.pages').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  const images=await rows.locator('.gear-icon span').evaluateAll(async nodes=>{
   const urls=new Set(nodes.map(el=>getComputedStyle(el).backgroundImage))
   for(const url of urls){
    const image=new Image()
    image.src=url.slice(5,-2)
    await image.decode()
   }
   return [urls.size,nodes.every(n=>n.style.backgroundImage.length<40)]
  })
  assert.deepEqual(images,[2,true])
  await rows.first().getByRole('button').tap()
  await page.locator('.confirm').waitFor()
  await tap('Следующая страница')
  assert.deepEqual(await ids(),Array.from({length:15},(_,i)=>16+i))
  await tap('Предыдущая страница')
  assert.equal(await page.locator('.confirm').count(),0)
  await page.getByRole('combobox',{name:'Вещи для разбора',exact:true}).selectOption('2')
  assert.deepEqual(await ids(),[31])
  await tap('Разобрать')
  await tap('Подтвердить')
  await page.getByText(/Разобрано/).waitFor()
  assert.deepEqual(await ids(),Array.from({length:15},(_,i)=>16+i))
  assert.ok(await page.getByRole('button',{name:'Следующая страница'}).isDisabled())
  await open()
  assert.equal(await page.locator('.pages option').count(),2)
  await tap('Следующая страница')
  assert.equal((await ids()).at(-1),30)
  assert.equal(await page.locator('.smithy .funds span').first().innerText(),'30')
 }finally{await page.close()}
}
