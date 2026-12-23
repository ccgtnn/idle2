import assert from 'node:assert/strict'
import {setTime} from './time-field.mjs'

// Exercise the downloaded HTML with a corrupt snapshot in an isolated browser profile.
export async function recover({page,click,see}){
 const key='idle2.diary.personal'
 const read=()=>page.evaluate(k=>localStorage.getItem(k),key)
 await click('История')
 await see('Скачать исходный файл')
 const input=page.locator('input[type=file]')
 const rows=[{id:1,date:'2026-12-22',kind:'task',done:false,title:'Из копии',importance:1}]
 const buffer=Buffer.from(JSON.stringify({version:1,format:'idle2-diary',rows}))
 await input.setInputFiles({name:'ok.json',mimeType:'application/json',buffer})
 await click('Отмена')
 assert.equal(await read(),'broken')
 await input.setInputFiles({name:'ok.json',mimeType:'application/json',buffer})
 await page.evaluate(()=>{
  const set=Storage.prototype.setItem
  Storage.prototype.setItem=function(...args){
   Storage.prototype.setItem=set
   throw new DOMException('full','QuotaExceededError')
  }
 })
 await click('Заменить дневник')
 await page.getByText(/^Замена не выполнена/).waitFor()
 assert.equal(await read(),'broken')
 assert.equal(await page.getByText(/Из копии/).count(),0)
 await click('Заменить дневник')
 await see('Дневник восстановлен и сохранён.')
 await page.reload()
 await click('История')
 await see('Из копии · В плане')
 await click('Сегодня')
 await page.locator('.tile').first().click()
 await click('Сохранить')
 await see('Подъём ещё не наступил')
 assert.deepEqual(JSON.parse(await read()).rows,rows)
 await setTime(page,'Подъём','05:59')
 await click('Сохранить')
 await see('5:29')
 await page.reload()
 await see('5:29')
}
