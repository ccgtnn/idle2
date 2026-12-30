import assert from 'node:assert/strict'

export async function diaryReplay(browser,base){
 const context=await browser.newContext({viewport:{width:360,height:640},hasTouch:true})
 context.setDefaultTimeout(10000)
 await context.addInitScript(()=>{Date.now=()=>1797997320000+performance.now()})
 const writer=await context.newPage(),reader=await context.newPage()
 const click=(p,name)=>p.getByRole('button',{name,exact:true}).click()
 const fits=async p=>assert.ok(await p.locator('main:visible').first().evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 try{
  await writer.setViewportSize({width:1440,height:900})
  for(const p of [writer,reader]){
   await p.goto(base)
   await p.locator('.unread').waitFor()
   await click(p,'Уведомления')
  }
  async function claim(p){
   await click(p,'Забрать подарок')
   // The 25th push-up can also award one normal ticket.
   await p.getByText(/^Билет призыва · 2[01]$/).waitFor()
   await click(p,'Закрыть')
   await click(p,'Назад')
   await click(p,'Pip-Boy')
   await fits(p)
  }
  await claim(writer)
  await writer.locator('#pushups').fill('25')
  await writer.getByText('Сохранено на устройстве',{exact:true}).waitFor()
  await claim(reader)
  await reader.locator('#pushups').fill('1')
  await reader.locator('footer').getByText(/Другая вкладка/).waitFor()
  await click(reader,'История')
  await click(reader,'Отменить черновик и загрузить актуальные записи')
  await click(reader,'Удалить черновик и загрузить записи')
  await reader.getByText('Актуальные записи загружены',{exact:true}).waitFor()
  await click(reader,'Сегодня')
  assert.equal(await reader.locator('#pushups').inputValue(),'25')
  await reader.locator('#pushups').fill('26')
  await reader.getByText('Сохранено на устройстве',{exact:true}).waitFor()
  await fits(reader)
  await writer.goto(base+'diary.html')
  assert.equal(await writer.locator('#pushups').inputValue(),'26')
 }finally{await context.close()}
}
