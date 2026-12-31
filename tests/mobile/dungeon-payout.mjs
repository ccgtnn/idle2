import assert from 'node:assert/strict'

// A fresh, isolated browser profile. Read the wallet only, never write a save.
export async function dungeonPayout(browser,url){
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(12000)
 const root=page.locator('idle-depths')
 const button=name=>page.getByRole('button',{name,exact:true}).click()
 const enter=async()=>{
  await button('Окрестности')
  await page.locator('.entrance button').click()
  await root.locator('.go').waitFor()
 }
 const read=()=>page.evaluate(async()=>{
  const get=req=>new Promise((resolve,reject)=>{
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
  })
  const db=await get(indexedDB.open('idle2.game.v2'))
  try{
   const store=db.transaction('records').objectStore('records')
   const [current,ops]=await Promise.all([get(store.get('current')),get(store.getAll(IDBKeyRange.bound('op/','op/\uffff')))])
   // IndexedDB returns UUID keys in lexical order. Revisions give commit order.
   const receipts=ops.sort((a,b)=>a.revision-b.revision).map(op=>op.result).filter(r=>r.type==='dungeon')
   return {wallet:current.wallet,xp:JSON.parse(current.dungeon?.base||'{}').xp??0,
    key:current.dungeon?.key,ops:receipts.map(r=>({kind:r.request.kind,amounts:r.amounts}))}
  }finally{db.close()}
 })
 const ready=()=>root.locator('header button:last-child:enabled').waitFor()
 const pause=()=>root.locator('header button').first().click()
 const swap=async(a,b)=>{
  await ready()
  const box=await root.locator('article canvas').boundingBox()
  for(const i of [a,b])await page.mouse.click(box.x+(i%5+.5)*box.width/5,box.y+(Math.floor(i/5)+.5)*box.height/5)
 }
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  await page.goto(url)
  await enter()
  const before=await read()
  await button('Войти · бесплатно')
  await ready()
  await pause()
  await root.locator('input[type=checkbox]').uncheck()
  await button('Продолжить')
  // Seed 43. Match two floors by tapping their boards, with no profile edits.
  for(const moves of [[[6,7],[18,23]],[[12,17],[4,9],[20,21],[5,6]]]){
   for(const [a,b] of moves)await swap(a,b)
   await button('Следующий бой')
  }
  await ready()
  await pause()
  await button('Сохранить и выйти')
  await root.waitFor({state:'detached'})
  const saved=await read()
  assert.ok(saved.key)
  assert.deepEqual(saved.ops.map(r=>r.kind),['start'])
  await page.reload()
  await enter()
  await button('Продолжить без оплаты')
  await ready()
  await pause()
  await button('Прервать забег')
  await button('Завершить забег')
  await root.locator('.portals').waitFor()
  await root.getByText('Сохранение…').waitFor({state:'hidden'})
  const paid=await read()
  assert.deepEqual(paid.ops.map(r=>r.kind),['start','end'])
  assert.equal(paid.key,'')
  assert.equal(paid.xp-before.xp,20)
  for(const [item,amount] of Object.entries({gold:21,crystals:2,portal3:1})){
   assert.equal(paid.ops[1].amounts[item],amount,item)
   assert.equal(paid.wallet[item]-(before.wallet[item]??0),amount,item)
  }
  await page.reload()
  await enter()
  const again=await read()
  assert.deepEqual(again.ops,paid.ops)
  assert.equal(again.xp,paid.xp)
  for(const item of ['gold','crystals','portal3'])assert.equal(again.wallet[item],paid.wallet[item])
  assert.deepEqual(errors,[])
 }finally{await page.close()}
}

// Run after npm run build:game. The standalone HTML uses the same wallet offline.
if(process.argv[1]===import.meta.filename){
 const {chromium}=await import('playwright-core')
 const browser=await chromium.launch({executablePath:process.env.CHROME})
 try{
  await dungeonPayout(browser,new URL('../../dist/standalone.html',import.meta.url).href)
  console.log('Dungeon offline: two victories, resume and one payout verified')
 }finally{await browser.close()}
}
