import assert from 'node:assert/strict'

// This isolated town fixture already has one collection and one upgrade.
export async function ledgerPages(page){
 await page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{
   const request=indexedDB.open('idle2.game.v2')
   request.onsuccess=()=>resolve(request.result)
   request.onerror=()=>reject(request.error)
  })
  try{
   const tx=db.transaction('records','readwrite')
   const store=tx.objectStore('records')
   const state=store.get('current')
   const collection=store.getAll(IDBKeyRange.bound('op/','op/\uffff'))
   collection.onsuccess=()=>{
    const row=collection.result.find(x=>x.result.kind==='collect')
    for(let i=0;i<29;i++){
     const id=crypto.randomUUID()
     store.add({...row,id,revision:state.result.revision++},'op/'+id)
    }
    store.put(state.result,'current')
   }
   await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)})
  }finally{db.close()}
 })
 await page.reload()
 const dialog=page.locator('dialog.vault[open]')
 await page.getByRole('button',{name:'Инвентарь',exact:true}).click()
 await dialog.getByRole('button',{name:'История',exact:true}).click()
 const rows=dialog.locator('article')
 const more=dialog.getByRole('button',{name:'Показать ещё',exact:true})
 await more.waitFor()
 assert.equal(await rows.count(),15)
 await more.click()
 await rows.nth(29).waitFor()
 assert.equal(await rows.count(),30)
 await more.click()
 await rows.nth(30).waitFor()
 assert.equal(await rows.count(),31)
 assert.equal(await more.count(),0)
 assert.equal(await dialog.locator('.cost').count(),1)
 await dialog.getByRole('button',{name:'Pip-Boy',exact:true}).click()
 await dialog.getByText('Пока нет операций.').waitFor()
 await dialog.getByRole('button',{name:'Дом',exact:true}).click()
 await more.waitFor()
 assert.equal(await rows.count(),15)
 assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
}
