import {practice} from './expedition.mjs'
import assert from 'node:assert/strict'
export async function recruitFlow(browser,base){
 for(const [seed,width,item,action] of [[2372,320,'ticket_normal','Призвать'],[2552,360,'chest_ssr','Открыть']]){
  const page=await browser.newPage({viewport:{width,height:width===320?568:707},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(6000)
  try{
   await page.addInitScript(value=>{
    const random=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(value):random(a)
    Date.now=()=>1797997320000+performance.now()
    window.summonContexts=0
    const Native=window.AudioContext
    window.AudioContext=class extends Native{
     constructor(...args){super(...args);window.summonContexts++}
    }
   },seed)
   await page.goto(base)
   const click=name=>page.getByRole('button',{name,exact:true}).click()
   if(width===320){
    await click('Поход')
    await click('К алтарю')
    await page.locator('.vault [aria-pressed=true]').filter({hasText:'Алтарь'}).waitFor()
    await click('Закрыть')
    await click('Назад')
   }
   await click('Pip-Boy')
   await page.getByLabel('Силовая').check()
   await page.getByText('Сохранено на устройстве',{exact:true}).waitFor()
   await click('‹ Поляна')
   await click('Инвентарь')
   const dialog=page.locator('dialog[open]')
   await dialog.locator('.bag [data-item='+item+']').click()
   await dialog.getByText('К алтарю ›').click()
   assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
   const contextsBefore=await page.evaluate(()=>window.summonContexts)
   const sound=dialog.getByRole('button',{name:'Звук призыва'})
   assert.equal(await sound.getAttribute('aria-pressed'),'true')
   if(item==='ticket_normal'){
    await sound.click()
    assert.equal(await sound.getAttribute('aria-pressed'),'false')
    assert.equal(await page.evaluate(()=>localStorage.getItem('idle2.altar.sound')),'off')
   }
   await click(action+' ×1')
   if(item==='chest_ssr'){
    await click('Отмена')
    assert.equal(await page.evaluate(()=>window.summonContexts),contextsBefore)
    await click(action+' ×1')
    await click('Подтвердить')
    await dialog.locator('.gate .corona').waitFor({state:'attached'})
    assert.equal(await dialog.locator('.corona i').count(),3)
   }
   await dialog.getByText('Получено · 1').waitFor()
   assert.equal(await page.evaluate(()=>window.summonContexts),contextsBefore+(item==='chest_ssr'?1:0))
   if(item==='chest_ssr')assert.match(await dialog.locator('.drops strong').innerText(),/SSR/)
   await dialog.locator('.drops button').click()
   await dialog.locator('.hero-profile .upgrade').waitFor()
   assert.ok(await dialog.getByRole('button',{name:'Следующая героиня'}).isDisabled())
   assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
   // Dispatch both clicks in the same task; browser scheduling must not put
   // the second tap outside the deliberately short upgrade lock.
   const raise=dialog.locator('.raise')
   await raise.evaluate(b=>{b.scrollIntoView({block:'center'});b.click();b.click()})
   await dialog.getByText('Получен уровень 2',{exact:true}).waitFor()
   assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
   await page.waitForFunction(()=>document.querySelector('.raise:enabled')!==null)
   assert.equal(await dialog.locator('.hero-profile [role=status]').innerText(),'Получен уровень 2')
   await page.reload()
   await page.locator('#tabs').getByRole('button',{name:'Героини'}).click()
   await dialog.getByText('Коллекция · 1 / 70').waitFor()
   assert.equal(await dialog.locator('.cards img').count(),70)
   await dialog.locator('.cards button').first().click()
   await dialog.getByText(/Ур. 2 \/ 35/).waitFor()
   await click('К коллекции')
   await dialog.getByRole('button',{name:'История'}).click()
   await dialog.locator('.cost [data-item='+item+']').waitFor()
   await dialog.locator('.cost [data-item=xp]').waitFor()
   assert.equal(await dialog.locator('article').count(),2)
   if(item==='ticket_normal'){
    await dialog.locator('nav').getByRole('button',{name:'Алтарь',exact:true}).click()
    assert.equal(await sound.getAttribute('aria-pressed'),'false')
    await sound.click()
    assert.equal(await sound.getAttribute('aria-pressed'),'true')
    await dialog.locator('nav').getByRole('button',{name:'История',exact:true}).click()
   }
   await click('Прокачка')
   assert.equal(await dialog.locator('article').count(),1)
   await practice(page)
   await page.reload()
   await click('Окрестности')
   await page.locator('.forest-entry').click()
   const map=page.locator('.journey')
   await map.getByLabel('Уровень 1',{exact:true}).waitFor()
   assert.equal(await map.locator('.sigil').count(),12)
   assert.equal(await map.locator('.sigil:enabled').count(),1)
   const flags=map.locator('.sigil .banner img')
   await flags.last().waitFor()
   assert.equal(await flags.count(),12)
   assert.equal(await map.locator('.boss .crystal').count(),1)
   await flags.evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
   assert.ok(await flags.evaluateAll(images=>images.every(img=>img.naturalWidth===280&&img.naturalHeight===380)))
   assert.notEqual(await flags.first().getAttribute('src'),await flags.last().getAttribute('src'))
   for(let i=1;i<8;i++)await click('Следующий регион')
   assert.ok(await map.getByLabel('Уровень 96 · Босс').isDisabled())
   for(let i=1;i<8;i++)await click('Предыдущий регион')
   await click('Уровень 1')
   await click('В бой')
   await page.locator('.base').first().waitFor({timeout:30000})
   await click('Пауза')
   await click('К карте')
   await click('В окрестности')
   await page.locator('.forest-entry').waitFor()
  }finally{await page.close()}
 }
}
