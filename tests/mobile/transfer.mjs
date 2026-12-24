import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

export async function transfer(browser,base){
 const source=await browser.newPage({viewport:{width:360,height:604}})
 const target=await browser.newPage({viewport:{width:360,height:707}})
 const click=(p,name)=>p.getByRole('button',{name,exact:true}).click()
 const saved=p=>p.getByText('Сохранено на устройстве',{exact:true}).waitFor()
 const open=async p=>{await click(p,'Инвентарь');await click(p,'Архив')}
 const download=async p=>{
  const pending=p.waitForEvent('download')
  await click(p,'Скачать полную копию игры')
  return JSON.parse(readFileSync(await (await pending).path(),'utf8'))
 }
 try{
  for(const p of [source,target]){
   p.setDefaultTimeout(5000)
   await p.addInitScript(()=>{Date.now=()=>1797997320000+performance.now()})
   await p.goto(base)
  }
  await click(source,'Pip-Boy')
  await source.getByLabel('Силовая').check()
  await source.locator('#pushups').fill('26')
  await saved(source)
  await click(source,'‹ Поляна')
  await open(source)
  const file=await download(source)
  const original=JSON.parse(file.payload)
  assert.equal(original.current.wallet.crystals,426)
  assert.equal(await source.locator('dialog input').count(),0)
  await open(target)
  const upload=data=>target.locator('dialog input').setInputFiles({
   name:'copy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))
  })
  await upload({...file,sha256:'invalid'})
  await target.getByText(/Архив повреждён/).waitFor()
  await upload({...original,current:{...original.current,wallet:{crystals:5000}}})
  await target.getByText(/Архив повреждён/).waitFor()
  await upload(original)
  await target.getByText(/Старый архив/).waitFor()
  await click(target,'Отмена')
  assert.equal(JSON.parse((await download(target)).payload).current.revision,0)
  await upload(file)
  await target.getByText(/Кристаллов 426/).waitFor()
  await target.evaluate(()=>{
   const add=IDBObjectStore.prototype.add
   IDBObjectStore.prototype.add=function(...args){
    IDBObjectStore.prototype.add=add
    add.apply(this,args)
    throw Error('abort during restore')
   }
  })
  await click(target,'Восстановить игру')
  await target.getByText(/Восстановление отменено/).waitFor()
  const failed=JSON.parse((await download(target)).payload)
  assert.equal(failed.current.revision,0)
  assert.deepEqual(failed.operations,[])
  await upload(file)
  await Promise.all([target.waitForEvent('load'),click(target,'Восстановить игру')])
  await open(target)
  const restored=JSON.parse((await download(target)).payload)
  assert.deepEqual(restored.current,original.current)
  assert.deepEqual(restored.operations,original.operations)
  assert.equal(await target.locator('dialog input').count(),0)
  await click(target,'Закрыть')
  await click(target,'Pip-Boy')
  assert.equal(await target.locator('#pushups').inputValue(),'26')
  await target.getByLabel('Силовая').uncheck()
  await saved(target)
  await target.getByLabel('Силовая').check()
  await saved(target)
  await click(target,'‹ Поляна')
  await open(target)
  assert.deepEqual(JSON.parse((await download(target)).payload).current.wallet,original.current.wallet)
  console.log('Two clean profiles: checksum, legacy, cancel, abort, restore, restart and replay passed')
 }finally{await source.close();await target.close()}
}
