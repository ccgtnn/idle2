import assert from 'node:assert/strict'
export async function albumFlow(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(7000)
 try{
  await page.goto(base)
  const sizes=await page.evaluate(async()=>{
   const manifest=await (await fetch(document.querySelector('link[rel=manifest]').href)).json()
   return Promise.all(manifest.icons.map(async icon=>{
    const img=new Image()
    img.src=icon.src
    await img.decode()
    return img.naturalWidth
   }))
  })
  assert.deepEqual(sizes,[192,512])
  await page.getByLabel('Настройки профиля').tap()
  await page.getByText('Игра доступна без сети').waitFor()
  await page.getByText('Установить Фелларию').tap()
  await page.getByText(/Android ·/).waitFor()
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.context().setOffline(true)
  await page.reload()
  await page.locator('#tabs').getByRole('button',{name:'Героини'}).tap()
  await page.locator('.lineup .entry').tap()
  const gallery=page.locator('dialog.album[open]'),view=page.locator('dialog.viewer[open]')
  for(let i=0;i<5;i++){
   await gallery.locator('.groups button').nth(i).tap()
   assert.equal(await gallery.locator('.tile').count(),10)
   assert.equal(await gallery.locator('.tile img').count(),10)
   await gallery.locator('.tile img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{
    img.loading='eager'
    return img.decode()
   })))
   assert.ok(await gallery.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  assert.equal(new Set(await gallery.locator('.groups button').evaluateAll(btns=>btns.map(b=>b.style.getPropertyValue('--accent')))).size,5)
  assert.equal(await gallery.locator('.ranks button').count(),1)
  for(const i of [1,2]){
   for(let f=0;f<4;f++){
    await gallery.locator('.groups button').nth(f).tap()
    if(!f)await gallery.locator('.ranks button').nth(i).tap()
    const imgs=gallery.locator('.tile img')
    assert.equal(await imgs.count(),i===1?3:2)
    await imgs.evaluateAll(nodes=>Promise.all(nodes.map(img=>img.decode())))
   }
   const name=i===1?'Элирия':'Лианна'
   await gallery.getByText(name).tap()
   await view.locator('img[alt="'+name+'"]').evaluate(el=>el.decode())
   await view.getByText('Навыки',{exact:true}).tap()
   assert.equal(await view.locator('.skill').count(),5)
   await view.getByText(i===1?/Сонный вираж/:/Про запас/).waitFor()
   await view.getByText('Арт',{exact:true}).tap()
   await view.getByLabel('Следующая').tap()
   await view.getByText(i===1?'Эйра':'Мира',{exact:true}).waitFor()
   await view.getByLabel('К альбому').tap()
   await gallery.getByLabel('Пробуждённые').tap()
   assert.equal(await gallery.locator('.tile').count(),10)
  }
  await gallery.getByLabel('Целительницы').tap()
  await gallery.getByText('Рената').tap()
  await view.locator('img').evaluate(el=>el.decode())
  assert.equal(await view.locator('img').getAttribute('alt'),'Рената')
  await view.getByLabel('Следующая').tap()
  await view.getByText('Дрёма').waitFor()
  await view.locator('img[alt="Дрёма"]').evaluate(el=>el.decode())
  await view.getByLabel('К альбому').tap()
  await gallery.getByLabel('Пробуждённые').tap()
  await gallery.getByText('Кицуна').tap()
  await view.locator('img[alt="Кицуна"]').evaluate(el=>el.decode())
  await view.getByLabel('К альбому').tap()
  await gallery.getByLabel('Закрыть альбом').tap()
  await page.getByText('Коллекция · 0 / 70').waitFor()
  const hand=page.locator('.lineup')
  await hand.getByLabel('Фильтр коллекции').selectOption('Пробуждённые')
  assert.equal(await hand.locator('.cards button').count(),10)
  await hand.getByLabel('Найти героиню').fill('хель')
  await hand.locator('.cards button').tap()
  await hand.getByText('Хельга · SSR',{exact:true}).waitFor()
  await hand.getByText('К алтарю ›').tap()
  const altar=page.locator('dialog[open] .altar')
  await altar.getByRole('button',{name:'Избранный',exact:true}).tap()
  const focus=altar.getByLabel('Избранная SSR')
  assert.equal(await focus.locator('option').count(),50)
  await focus.selectOption('ssr50')
  await altar.getByText('Избранная · Хельга',{exact:true}).waitFor()
  await altar.locator('.veil img').evaluate(img=>img.decode())
  await altar.getByRole('button',{name:'Сундук SR',exact:true}).tap()
  await altar.locator('summary').tap()
  assert.equal(await altar.locator('.chance').count(),12)
  assert.ok(await page.locator('dialog[open]').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
 }finally{await page.close()}
}
