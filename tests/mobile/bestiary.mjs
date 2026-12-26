import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME})
try{
 const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true})
 const errors=[]
 page.setDefaultTimeout(12000)
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('dist-sandboxes/Idle-II-Bestiary.html').href)
 const button=name=>page.getByRole('button',{name,exact:true}).click()
 const sprite=async i=>{
  await page.waitForSelector('canvas[data-sprite="'+i+'"]')
  assert(await page.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>200)))
 }
 await sprite(30)
 assert.equal(await page.locator('.grid button').count(),32)
 // Validate the actual atlas used for thumbnails and motion, including eye highlights.
 await page.locator('.grid button i').evaluateAll(async icons=>{
  for(const [id,x,y,opaque] of [[4,321,205,false],[4,182,238,false],[4,313,215,true],[15,322,195,false],[18,330,225,false],[25,318,211,false],[31,117,227,false]]){
   const img=new Image()
   img.src=getComputedStyle(icons[id]).backgroundImage.slice(5,-2)
   await img.decode()
   const ctx=document.createElement('canvas').getContext('2d')
   ctx.drawImage(img,id%4*416+x,Math.floor(id%8/4)*416+y,1,1,0,0,1,1)
   if(ctx.getImageData(0,0,1,1).data[3]!==Number(opaque)*255)throw Error('Bad alpha at '+[id,x,y])
  }
 })
 await page.locator('.open').click()
 await button('Потомство')
 await button('Яйцо роя')
 await sprite(21)
 await button('Параметры')
 assert(await page.getByLabel('Скорость',{exact:true}).isDisabled())
 await page.locator('.open').click()
 await button('Все')
 await button('Рабочий')
 const hp=page.getByLabel('Здоровье',{exact:true})
 await hp.fill('145')
 await hp.press('Tab')
 await button('Поле боя')
 await button('Пауза')
 await page.getByLabel('Положение на пути').fill('0.6')
 await button('Эффекты')
 await page.locator('select').selectOption({label:'Барьер'})
 await button('✦ Эффект')
 await page.reload()
 await sprite(30)
 await button('Вперёд')
 await button('Вперёд')
 await sprite(0)
 await button('Параметры')
 assert.equal(await hp.inputValue(),'145')
 await button('Сбросить образец')
 assert.equal(await hp.inputValue(),'85')
 await button('Тактика')
 for(let i=1;i<32;i++){
  await button('Вперёд')
  await sprite(i)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await page.setViewportSize({width:1366,height:850})
 await page.locator('aside').waitFor()
 assert.deepEqual(errors,[])
 console.log('Bestiary: all 32 portraits, field, controls, local settings')
}finally{await browser.close()}
