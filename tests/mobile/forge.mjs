import assert from 'node:assert/strict'
// Do not let Playwright wait for re-enabling before the second press.
async function repeatPurchase(button){
 const blocked=await button.evaluate(el=>{
  const price=el.textContent
  return new Promise((resolve,reject)=>{
   const change=new MutationObserver(()=>{
    if(el.textContent===price)return
    clearTimeout(timer)
    change.disconnect()
    // Let Vue release the in-flight lock after publishing the new price.
    setTimeout(()=>{
     const locked=el.disabled
     el.click()
     resolve(locked)
    },0)
   })
   const timer=setTimeout(()=>{
    change.disconnect()
    reject(Error('Цена после покупки не обновилась'))
   },5000)
   change.observe(el,{subtree:true,childList:true,characterData:true})
   el.click()
  })
 })
 assert.equal(blocked,true)
}
export async function forgeFlow(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 page.setDefaultTimeout(8000)
 const tap=name=>page.getByRole('button',{name,exact:true}).tap()
 const enter=async()=>{
  await tap('Поселение')
  await page.locator('#content .line').filter({hasText:'Кузница'}).tap()
 }
 const back=async()=>{await tap('Назад');await tap('Назад')}
 const check=async sel=>assert.ok(await page.locator(sel).evaluate(d=>d.scrollWidth<=d.clientWidth+1))
 try{
  await page.addInitScript(()=>{Date.now=()=>1797997320000+Number(sessionStorage.getItem('offset')??0)})
  await page.goto(base)
  await tap('Уведомления');await tap('Забрать подарок')
  await tap('Призвать ×1');await page.getByText('Получено · 1').waitFor()
  await tap('Закрыть');await tap('Назад')
  await tap('Героини')
  await page.locator('.cards button').first().tap()
  await tap('Экипировка')
  const frames=page.locator('.gear .paper .gear-icon')
  assert.equal(await frames.count(),4)
  assert.equal(await frames.locator('.corner').count(),16)
  assert.ok(await frames.evaluateAll(icons=>icons.every(icon=>{
   const box=icon.getBoundingClientRect(),slot=icon.closest('button').getBoundingClientRect()
   return Math.abs(box.width-box.height)<1&&box.left>=slot.left&&box.right<=slot.right
  })))
  const owner=await page.locator('.gear img').getAttribute('alt')
  assert.ok(await page.getByRole('button',{name:'Следующая героиня'}).isDisabled())
  await tap('Браслет')
  await tap('В кузницу · Браслет ›')
  await tap('Открыть бесплатно · 100 руды в подарок')
  await check('.vault')
  await page.locator('.recipes [aria-pressed=true]').filter({hasText:'Браслет'}).waitFor()
  await page.getByText('Скорость атаки +1.5%',{exact:true}).waitFor()
  await page.getByLabel('Комплект',{exact:true}).selectOption('blade')
  await page.locator('.set-card').getByText('Клинок',{exact:true}).waitFor()

  await tap('Выковать ×1 · 8 с')
  await page.locator('.job').waitFor()
  assert.ok(await page.getByRole('button',{name:'Забрать',exact:true}).isDisabled())
  await tap('К экипировке')
  assert.equal(await page.locator('.gear img').getAttribute('alt'),owner)
  assert.equal(await page.locator('.paper [aria-pressed=true]').getAttribute('aria-label'),'Браслет')
  await page.evaluate(()=>sessionStorage.setItem('offset','5400000'))
  await page.reload();await enter()
  await tap('Забрать')
  await page.getByText(/Заказ получен/).waitFor()
  await tap('Собрать · 30')
  await page.getByText('Добыча руды',{exact:true}).waitFor()
  await check('#content')
  await back()
  await tap('Героини')
  await page.locator('.cards button').first().tap()
  await tap('Экипировка')
  assert.equal(await page.locator('.upgrade').count(),0)
  await tap('Браслет')
  await tap('Надеть')
  await page.locator('.gear .options b').waitFor()
  const profile=page.locator('.hero-profile')
  assert.equal(await profile.evaluate(el=>el.getAnimations({subtree:true}).length),0)
  assert.equal(await profile.locator('.flare').count(),0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await profile.evaluate(el=>{
   window.pulses=[]
   el.addEventListener('animationstart',e=>{
    if(e.target.matches('.flare'))window.pulses.push(e.target.closest('button').getAttribute('aria-label'))
   })
  })
  await page.locator('.gear button').filter({hasText:'Улучшить'}).tap()
  await page.locator('.gear .parameters').getByText('+1.7%',{exact:true}).waitFor()
  await page.waitForFunction(()=>window.pulses.length>0)
  await profile.locator('.flare').waitFor({state:'detached'})
  assert.deepEqual(await page.evaluate(()=>window.pulses),['Браслет'])
  await check('.vault')
  await tap('Героиня')
  await page.locator('.upgrade').getByText('+1.7%',{exact:true}).waitFor()
  await check('.vault')
  await page.reload();await tap('Героини')
  await page.locator('.cards button').first().tap()
  await tap('Экипировка')
  assert.equal(await page.locator('.upgrade').count(),0)
  assert.equal(await page.locator('.paper [aria-pressed=true]').getAttribute('aria-label'),'Браслет')
  await page.locator('.gear .options b').waitFor()
  await tap('Снять')
  await page.locator('.gear .hint').getByText('Снято').waitFor()
  await tap('Закрыть')
  await enter();await tap('Разбор')
  await tap('Разобрать');await tap('Отмена')
  await tap('Разобрать');await tap('Подтвердить')
  await page.getByText('Вещей пока нет').waitFor()
  // A crafted pair activates a real bonus and survives a return to the hero sheet.
  await page.evaluate(()=>sessionStorage.setItem('offset','86400000'))
  await page.reload();await enter()
  await page.getByRole('button',{name:/^Собрать · /}).tap()
  await tap('Меч')
  await page.getByLabel('Комплект',{exact:true}).selectOption('blade')
  await tap('Выковать ×1 · 8 с')
  await page.evaluate(()=>sessionStorage.setItem('offset','86410000'))
  await tap('Забрать')
  await tap('Доспех')
  await page.getByLabel('Комплект',{exact:true}).selectOption('blade')
  await tap('Выковать ×1 · 8 с')
  await page.evaluate(()=>sessionStorage.setItem('offset','86420000'))
  await tap('Забрать')
  await back();await tap('Героини')
  await page.locator('.cards button').first().tap()
  await tap('Экипировка')
  await tap('Автоподбор из свободных вещей')
  const set=page.locator('.worn-sets .set-card')
  await set.getByText('Клинок',{exact:true}).waitFor()
  await set.getByText('2/4',{exact:true}).waitFor()
  assert.equal(await set.locator('.effects .active').count(),1)
  await page.locator('.gear .parameters').getByText('+6%',{exact:true}).waitFor()
  await check('.vault')

  // Plenty of ore for two purchases. The second press must not pay the next price.
  await tap('Меч')
  const improve=page.locator('.gear .detail button').filter({hasText:'Улучшить'})
  const funds=selector=>page.locator(selector).evaluateAll(nodes=>nodes.slice(0,2).map(n=>Number(n.textContent.replace(/\s/g,''))))
  const gearFunds=()=>funds('.gear .resources span')
  const [ore,gold]=await gearFunds()
  assert.ok(ore>=75&&gold>=300)
  await repeatPurchase(improve)
  await page.locator('.gear .hint').getByText('Улучшение').waitFor()
  await page.locator('.gear .detail button:enabled').filter({hasText:'Улучшить'}).waitFor()
  assert.match(await page.locator('.gear .detail strong').first().innerText(),/ур. 2 \//)
  assert.deepEqual(await gearFunds(),[ore-30,gold-100])
  await improve.tap()
  await page.locator('.gear .detail').getByText(/ур. 3 \//).waitFor()
  assert.deepEqual(await gearFunds(),[ore-75,gold-300])
  // Earn enough ore to afford two consecutive forge expansions.
  await tap('Закрыть')
  await enter()
  for(let day=2;day<=6;day++){
   await page.evaluate(day=>sessionStorage.setItem('offset',String(day*86400000)),day)
   await tap('Собрать · 480')
   await page.getByRole('button',{name:'Собрать · 0',exact:true}).waitFor()
  }
  const forgeFunds=()=>funds('.smithy .funds span')
  const [stock,coins]=await forgeFunds()
  assert.ok(stock>=2350&&coins>=1500)
  await tap('Кузница · 1')
  await repeatPurchase(page.getByRole('button',{name:'Улучшить до ур. 2',exact:true}))
  await page.locator('.smithy button:enabled').filter({hasText:'Улучшить до ур. 3'}).waitFor()
  assert.deepEqual(await forgeFunds(),[stock-1000,coins-500])
  await page.reload();await enter()
  await page.getByRole('button',{name:'Кузница · 2',exact:true}).waitFor()
  assert.deepEqual(await forgeFunds(),[stock-1000,coins-500])

 }finally{await page.close()}
}

export async function forgeLab(browser,sandbox){
 const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(8000)
 const tap=name=>page.getByRole('button',{name,exact:true}).tap()
 try{
  await page.goto(sandbox)
  await tap('Кузница')
  await tap('Открыть бесплатно · 100 руды в подарок')
  await tap('+1 час')
  await tap('Собрать · 20')
  await page.getByText('Добыча руды',{exact:true}).waitFor()
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=320))
 }finally{await page.close()}
}
