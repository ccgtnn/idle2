import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const html=readFileSync('dist-sandboxes/Fellaria-Farm.html','utf8')
const initial='stock:{},levels:{well:0,store:0,cart:0,oven:0,mill:0,dairy:0}'
assert.equal(html.split(initial).length,2)
// A late-game UI fixture in the test process only. The normal build is unchanged.
const fixture=html.replace(initial,'stock:{egg:10,wheat:10,milk:10,flour:5,cheese:5,fineFlour:4,malt:4,grainMix:4,butter:4,agedCheese:4,creamCheese:4,bun:1,maltBread:1,feastPie:1},levels:{well:0,store:9,cart:8,oven:9,mill:8,dairy:8}')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height] of [[320,568],[360,800],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.install()
  await page.setContent(fixture)
  const button=name=>page.getByRole('button',{name,exact:true})
  await button('Пекарня').click()
  const panel=page.locator('article.oven')
  assert.equal(await panel.locator('[data-recipe]').count(),6)
  assert.equal(await panel.locator('.station-heading strong').innerText(),'0 / 3')
  await page.clock.pauseAt(new Date(Date.now()+1000))
  for(const item of ['cake','bun','feastPie','bread']) await panel.locator('[data-recipe='+item+']').click()
  assert.equal(await panel.locator('.running-job').count(),3)
  assert.equal(await panel.locator('.queued-jobs span').count(),1)
  assert.equal(await panel.locator('.station-heading strong').innerText(),'3 / 3')
  assert(await panel.locator('.craftGood').evaluateAll(nodes=>nodes.length>0&&nodes.every(el=>getComputedStyle(el).backgroundImage!=='none')))
  await panel.locator('header').scrollIntoViewIfNeeded()
  if(width===390)await page.screenshot({path:'/tmp/fellaria-production.png'})
  await page.clock.runFor(40000)
  assert.equal(await panel.locator('.running-job').count(),0)
  await button('Закрыть').click()
  for(const [name,site] of [['Мельница','mill'],['Сыроварня','dairy']]){
   await button(name).click()
   assert.equal(await page.locator('article.'+site+' [data-recipe]').count(),4)
   await button('Закрыть').click()
  }
  assert.deepEqual(errors,[])
  console.log('Production UI',width,height,'OK')
  await page.close()
 }
}finally{await browser.close()}
