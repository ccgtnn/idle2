import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

export async function diaryHistory(browser,base){
 const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(10000)
 try{
  const rows=Array.from({length:61},(_,i)=>({
   id:i+1,date:i<6?'2024-01-01':'2024-01-02',kind:'task',
   title:'Дело '+(i+1),importance:1,done:false
  }))
  await p.addInitScript(rows=>localStorage.setItem('idle2.diary.personal',
   JSON.stringify({format:'idle2-diary',version:1,rows})),rows)
  await p.goto(base+'diary.html')
  const click=name=>p.getByRole('button',{name,exact:true}).tap()
  const records=p.locator('button.record')
  await click('История')
  await records.first().waitFor()
  assert.equal(await records.count(),30)
  const nav=p.getByRole('navigation',{name:'Страницы истории'})
  assert.ok(await nav.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await click('Старее')
  await records.first().getByText('Дело 31 · В плане').waitFor()
  await click('Самые старые')
  await records.getByText('Дело 1 · В плане').waitFor()
  assert.equal(await records.count(),1)
  await records.tap()
  await p.getByLabel(/Название/).fill('Первое дело')
  await click('Сохранить')
  await click('История')
  await records.getByText('Первое дело · В плане').waitFor()
  await p.setViewportSize({width:1440,height:900})
  await click('Самые новые')
  await records.first().getByText('Дело 61 · В плане').waitFor()
  await p.getByText('Резервная копия',{exact:true}).tap()
  const download=p.waitForEvent('download')
  await click('Скачать JSON')
  const saved=JSON.parse(readFileSync(await (await download).path(),'utf8'))
  rows[0].title='Первое дело'
  assert.deepEqual(saved.rows,rows)
 }finally{await p.close()}
}
