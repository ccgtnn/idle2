import assert from 'node:assert/strict'

export async function diaryReplay(browser,base){
 const context=await browser.newContext({viewport:{width:360,height:640},hasTouch:true})
 context.setDefaultTimeout(7000)
 await context.addInitScript(()=>{Date.now=()=>1797997320000})
 const writer=await context.newPage(),reader=await context.newPage()
 const tap=(p,name)=>p.getByRole('button',{name,exact:true}).tap()
 const fits=async p=>assert.ok(await p.locator('main:visible').first().evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 try{
  await writer.setViewportSize({width:1440,height:900})
  for(const p of [writer,reader]){
   await p.goto(base)
   await p.locator('.unread').waitFor()
   await tap(p,'Уведомления')
  }
  async function claim(p){
   await tap(p,'Забрать подарок')
   await p.getByText('Билет призыва · 20',{exact:true}).waitFor()
   await tap(p,'Закрыть')
   await tap(p,'Назад')
   await tap(p,'Pip-Boy')
   await fits(p)
  }
  await claim(writer)
  await writer.locator('#pushups').fill('25')
  await writer.getByText('Сохранено на устройстве',{exact:true}).waitFor()
  await claim(reader)
  await tap(reader,'Добавить · Отжимания')
  await reader.locator('footer').getByText(/Другая вкладка/).waitFor()
  await tap(reader,'История')
  await tap(reader,'Отменить черновик и загрузить актуальные записи')
  await tap(reader,'Удалить черновик и загрузить записи')
  await reader.getByText('Актуальные записи загружены',{exact:true}).waitFor()
  await tap(reader,'Сегодня')
  assert.equal(await reader.locator('#pushups').inputValue(),'25')
  await tap(reader,'Добавить · Отжимания')
  await reader.getByText('Сохранено на устройстве',{exact:true}).waitFor()
  await fits(reader)
  await writer.goto(base+'diary.html')
  assert.equal(await writer.locator('#pushups').inputValue(),'26')
 }finally{await context.close()}
}
