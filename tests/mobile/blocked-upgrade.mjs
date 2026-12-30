import assert from 'node:assert/strict'

// An old client that doesn't release its connection must not cause a silent upgrade later.
export async function blockedUpgrade(browser,base){
 const context=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 context.setDefaultTimeout(10000)
 const name='idle2.game.v2'
 try{
  const holder=await context.newPage()
  await holder.goto(base+'manifest.webmanifest')
  await holder.evaluate(name=>new Promise((resolve,reject)=>{
   const r=indexedDB.open(name,1)
   r.onupgradeneeded=()=>r.result.createObjectStore('records').put('preserve','probe')
   r.onsuccess=()=>{window.connection=r.result;resolve()}
   r.onerror=()=>reject(r.error)
  }),name)
  const game=await context.newPage()
  await game.goto(base)
  const notice=game.locator('#hub [role=alert]').filter({hasText:'Закройте другие вкладки игры'})
  await notice.waitFor()
  assert.ok(await notice.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await holder.close()
  const snapshot=()=>game.evaluate(name=>new Promise((resolve,reject)=>{
   const r=indexedDB.open(name)
   r.onerror=()=>reject(r.error)
   r.onsuccess=()=>{
    const db=r.result
    const read=db.transaction('records').objectStore('records').get('probe')
    read.onsuccess=()=>resolve([db.version,read.result])
    read.onerror=()=>reject(read.error)
    db.close()
   }
  }),name)
  assert.deepEqual(await snapshot(),[1,'preserve'])
  await game.reload()
  await game.locator('#talk').waitFor()
  assert.equal(await notice.count(),0)
  assert.deepEqual(await snapshot(),[2,'preserve'])
 }finally{await context.close()}
}
