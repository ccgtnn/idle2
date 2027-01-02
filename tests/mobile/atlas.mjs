import assert from 'node:assert/strict'

export async function atlasFlow(browser,base){
 const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
 page.setDefaultTimeout(9000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const atlas=page.locator('dialog.atlas[open]')
 const tap=label=>atlas.getByRole('button',{name:label,exact:true}).tap()
 async function open(){
  await page.locator('#tabs').getByRole('button',{name:'Героини'}).tap()
  await page.locator('.books-entry').tap()
  await atlas.waitFor()
 }
 try{
  await page.goto(base)
  await open()
  const covers=atlas.locator('.shelf button')
  assert.equal(await covers.count(),4)
  for(const [i,total] of [15,15,17,14].entries()){
   await covers.nth(i).tap()
   const chapters=atlas.locator('.chapter')
   assert.equal(await chapters.count(),total)
   if(i===0){
    await chapters.first().tap()
    await atlas.locator('.choice:enabled').nth(1).tap()
    await tap('Главы')
   }
   await chapters.last().tap()
   await atlas.getByText(/Автовыборов/).waitFor()
   assert.ok(await atlas.locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth))
   assert.ok(await atlas.evaluate(el=>{
    const [header,body,footer]=Array.from(el.children,n=>n.getBoundingClientRect())
    return el.scrollTop===0&&header.bottom<=body.top+1&&body.bottom<=footer.top+1&&footer.bottom<=innerHeight+1
   }))
   const step=Number((await atlas.locator('footer span').innerText()).match(/\d+/)[0])
   const auto=Number((await atlas.getByText(/Автовыборов/).innerText()).match(/\d+/)[0])
   assert.equal(auto,step-1-(i===0?1:0))
   if(i===3)break
   await tap('Главы')
   await tap('Книги')
  }
  const choices=atlas.locator('.choice:enabled')
  for(let step=0;step<5;step++){
   await choices.first().tap()
   if(step<4)await atlas.locator('article .primary').tap()
  }
  await atlas.getByText('Финал · Два билета').waitFor()
  await tap('Изменить ответ')
  await choices.last().tap()
  await atlas.getByText('Финал · До конца дождя').waitFor()
  await tap('Главы')
  await tap('Книги')
  await covers.first().tap()
  await atlas.locator('.chapter').first().tap()
  assert.equal(await choices.nth(1).getAttribute('aria-pressed'),'true')
  await choices.first().tap()
  assert.equal(await atlas.getByText(/Автовыборов/).count(),0)
  await tap('Закрыть атлас')
  await page.reload()
  await open()
  await covers.last().tap()
  await tap('Читать с начала')
  await atlas.getByText('Решение 1 / 60').waitFor()
  assert.deepEqual(errors,[])
 }finally{await page.close()}
}
