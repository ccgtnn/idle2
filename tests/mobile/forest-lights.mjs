import assert from 'node:assert/strict'
const key='idle2.forest-lights.demo.campaign.v12'
export default async function forest({page}){
 const end=page.locator('#end')
 await page.waitForSelector('#end:enabled',{timeout:30000})
 assert(await page.locator('#leaveForest').isHidden())
 await end.click()
 const snapshot=await page.evaluate(k=>localStorage.getItem(k),key)
 assert(snapshot)
 await page.reload()
 await page.waitForSelector('#end:enabled',{timeout:30000})
 assert.equal(await page.locator('#day').textContent(),'День '+JSON.parse(snapshot).day)
 await page.locator('#training').click()
 await page.locator('#engage').click()
 await page.locator('#aux').click()
 await page.locator('#backMap').click()
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),snapshot)
}

export async function forestIntegration(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 const requests=[],errors=[]
 page.on('request',req=>requests.push(req.url()))
 page.on('pageerror',err=>errors.push(err.message))
 try{
  await page.goto(base)
  await page.getByRole('button',{name:'Окрестности',exact:true}).tap()
  const link=page.getByRole('link',{name:/Огни за лесом/})
  await link.waitFor()
  assert(!requests.some(url=>url.includes('forest-lights')))
  for(const width of [320,360,390,480]){
   await page.setViewportSize({width,height:568})
   const cards=await page.getByRole('link',{name:/Хроники Скверны/}).boundingBox()
   const lights=await link.boundingBox()
   assert(lights.y>=cards.y+cards.height&&lights.y+lights.height<=568,'Forest entry overlap at '+width)
  }
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:90000})
  await page.evaluate(k=>localStorage.setItem(k,'demo-only'),key)
  await link.tap()
  await page.waitForSelector('#end:enabled')
  assert.equal(await page.locator('#day').textContent(),'День 1')
  await page.locator('#end').tap()
  await page.waitForFunction(async()=>!!await caches.match(location.href))
  await page.context().setOffline(true)
  await page.reload()
  await page.waitForSelector('#end:enabled')
  assert.equal(await page.locator('#day').textContent(),'День 2')
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'demo-only')
  await page.locator('#leaveForest').tap()
  await link.waitFor()
  assert.deepEqual(errors,[])
 }finally{await page.close()}
}
