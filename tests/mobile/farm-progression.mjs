import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const html=readFileSync('dist-sandboxes/Fellaria-Farm.html','utf8')
assert.equal(html.split('money:60,').length,2)
// In-memory fixture: purchase controls are exercised on the real built page.
// The delivered build retains its ordinary 60 starting coins.
const testHtml=html.replace('money:60,','money:100000,')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height] of [[320,568],[360,800],[390,844]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install()
  await p.setContent(testHtml)
  const button=name=>p.getByRole('button',{name,exact:true})
  await button('Пауза').click()
  if(await button('Графика · Canvas').count())await button('Графика · Canvas').click()
  await button('Продолжить').click()
  for(let lv=2;lv<=10;lv++){
   await button('Колодец').click()
   await button('Улучшить').click()
   if(lv===4||lv===7){
    const panel=p.locator('article.well')
    assert.equal(await panel.locator('.branch-option').count(),2)
    assert(await panel.locator('.branch-option').evaluateAll(nodes=>nodes.every(el=>el.clientHeight>=42)))
    await panel.locator('.branch-option').first().click()
   }
   assert.equal(await p.locator('article.well').count(),0)
   assert.equal(await p.locator('.site-well .building-rank').innerText(),['I','II','III','IV','V','VI','VII','VIII','IX','X'][lv-1])
   assert.equal(await p.locator('.site-well .facade.tier'+(lv<4?0:lv<7?1:2)).count(),1)
  }
  await button('Колодец').click()
  assert(await button('Улучшить').isDisabled())
  assert.equal(await button('Автополив').getAttribute('aria-pressed'),'false')
  await button('Автополив').click()
  assert.equal(await button('Автополив').getAttribute('aria-pressed'),'true')
  await button('Закрыть').click()
  await button('Развитие фермы').click()
  assert.equal(await p.locator('.levels-grid div').count(),60)
  assert.equal(await p.locator('.levels-grid .current').count(),6)
  assert.equal(await p.locator('.models [aria-current=true]').count(),6)
  assert.deepEqual(errors,[])
  console.log('Advanced UI',width,height,'OK')
  await p.close()
 }
}finally{await browser.close()}
