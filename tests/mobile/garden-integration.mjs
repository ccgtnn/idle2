import assert from 'node:assert/strict'

export async function gardenIntegration(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 const requests=[],errors=[]
 page.on('request',r=>requests.push(r.url()))
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(10000)
 const link=page.getByRole('link',{name:/Сад Фелларии/})
 const role=name=>page.getByRole('button',{name,exact:true})
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('idle2.game.alchemy.v1')))
 try{
  await page.goto(base)
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:90000})
  assert.equal(await page.evaluate(async()=>!!await caches.match('./garden.html')),false)
  await role('Окрестности').tap()
  await link.waitFor()
  for(const width of [320,360,390,430]){
   await page.setViewportSize({width,height:568})
   const g=await link.boundingBox(),c=await page.locator('.cards-entry').boundingBox()
   const forest=await page.locator('.lights-entry').boundingBox()
   assert(forest.y>=g.y+g.height && forest.y+forest.height<=568)
   assert(g.x>=c.x+c.width && g.x+g.width<=width && g.y+g.height<=568)
  }
  assert(!requests.some(url=>url.includes('garden.html')))
  await page.evaluate(()=>localStorage.setItem('idle2.fellaria.alchemy.v1','sandbox-only'))
  await link.tap()
  await role('Субстрат').tap()
  const before=await saved()
  await page.locator('.compost button').first().tap()
  await page.waitForFunction(async()=>!!await caches.match('./garden.html'))
  await page.context().setOffline(true)
  await page.reload()
  await role('Меню').tap()
  const after=await saved()
  assert.equal(after.supply,before.supply+2)
  assert.equal(after.materials[0],before.materials[0]-1)
  assert.equal(await page.evaluate(()=>localStorage.getItem('idle2.fellaria.alchemy.v1')),'sandbox-only')
  await page.getByRole('link',{name:/В Окрестности/}).tap()
  await link.waitFor()
  assert.deepEqual(errors,[])
 }finally{await page.close()}
}
