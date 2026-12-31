import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
const key='idle2.fellaria.garden.v1'
try{
 const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true})
 const p=await ctx.newPage(),url=pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Garden.html').href
 await p.goto(url)
 await p.getByRole('button',{name:'Меню',exact:true}).click()
 await p.getByRole('button',{name:/^Цветочная аллея/}).click()
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 await click('Меню')
 const original=await read()
 const [download]=await Promise.all([p.waitForEvent('download'),click('Экспорт сада')])
 assert.deepEqual(JSON.parse(readFileSync(await download.path(),'utf8')).cells,original.cells)
 const input=p.locator('input[type=file]')
 await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('broken')})
 await p.getByRole('dialog').getByText('Сохранение сада повреждено или имеет неизвестную версию.').waitFor()
 assert.deepEqual((await read()).cells,original.cells)
 await input.setInputFiles({name:'garden.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...original,coins:250}))})
 await p.getByRole('dialog').waitFor({state:'hidden'})
 assert.equal((await read()).coins,250)
 await click('Меню')
 const {version,decor,awards,...base}=original
 const legacy={...base,version:1,cells:[...base.cells],coins:250}
 legacy.cells[5]={kind:'decor',decor:2};legacy.cells[9]={kind:'decor',decor:0};legacy.cells[11]={kind:'decor',decor:1}
 await input.setInputFiles({name:'old-garden.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))})
 await p.getByRole('dialog').waitFor({state:'hidden'})
 const migrated=await read()
 assert.equal(migrated.version,2);assert.equal(migrated.coins,250);assert.equal(migrated.cells[5],null);assert.equal(migrated.decor[4],2)
 assert.equal(migrated.cells[4].cultivar,legacy.cells[4].cultivar)
 await p.getByRole('button',{name:'Скамейка · Левая скамейка',exact:true}).waitFor()
 await p.evaluate(k=>localStorage.setItem(k,'{"version":3}'),key)
 await p.reload()
 await click('Меню')
 await p.getByRole('button',{name:/^Цветочная аллея/}).click()
 await p.getByText('Старая копия защищена. Импортируй исправное сохранение.').waitFor()
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'{"version":3}')
 await ctx.close()
 console.log('Garden JSON export, import, invalid and future protection OK')
}finally{await b.close()}
