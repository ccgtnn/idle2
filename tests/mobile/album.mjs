import assert from 'node:assert/strict'
export async function albumFlow(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(7000)
 try{
  await page.goto(base)
  await page.locator('#tabs').getByRole('button',{name:'Героини'}).tap()
  await page.locator('.lineup .entry').tap()
  const gallery=page.locator('dialog.album[open]'),view=page.locator('dialog.viewer[open]')
  for(let i=0;i<5;i++){
   await gallery.locator('.groups button').nth(i).tap()
   assert.equal(await gallery.locator('.tile').count(),10)
   assert.equal(await gallery.locator('.tile img').count(),i<3?10:0)
   assert.ok(await gallery.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  await gallery.getByText('Целительницы').tap()
  await gallery.getByText('Рената').tap()
  await view.locator('img').evaluate(el=>el.decode())
  assert.equal(await view.locator('img').getAttribute('alt'),'Рената')
  await view.getByLabel('Следующая').tap()
  await view.getByText('Дрёма').waitFor()
  await view.getByText('Иллюстрация готовится').waitFor()
  await view.getByLabel('К альбому').tap()
  await gallery.getByLabel('Закрыть альбом').tap()
  await page.getByText('Коллекция · 0 / 5').waitFor()
 }finally{await page.close()}
}
