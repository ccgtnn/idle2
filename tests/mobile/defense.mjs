export default async function({page,click}){
 if(await page.locator('.guide').count())throw Error('Unexpected guide')
 await page.getByRole("button",{name:"Метки ✦"}).click()
 const markers=page.locator(".sigil .banner img")
 if(await markers.evaluateAll(images=>new Set(images.map(img=>img.src)).size)!==3)throw Error("Expected three flag states")
 for(let i=0;i<7;i++)await page.locator(".journey header button").click()
 await page.getByLabel("Уровень 1",{exact:true}).click()
 await click("В бой")
 await page.locator('.base').first().waitFor({timeout:30000})
 await page.locator('.enterWatch').click()
 await page.getByLabel('Тестовая волна').selectOption('10')
 await page.locator('.mastery .go').click()
 await page.getByLabel('Позиция 1',{exact:true}).click()
 await page.getByLabel('Поиск героини').fill('Мира')
 await page.locator('.shop30 .confirm').click()
 await page.locator('.pad .ranger').waitFor()
 await page.getByLabel('Позиция 2',{exact:true}).click()
 await page.getByLabel('Поиск героини').fill('Шана')
 await page.locator('.shop30 .confirm').click()
 await page.locator('.pad .portrait').waitFor()
 await page.getByLabel('Позиция 2',{exact:true}).click()
 await page.locator('.shop30 .paths button').first().click()
 await page.locator('.shop30[data-revision="1"]').waitFor()
 await page.getByLabel('Закрыть',{exact:true}).click()
 await page.getByLabel('Пауза').click()
 await click('К обычному бою')
 await page.getByLabel('Позиция 1',{exact:true}).click()
 await page.locator('.pick').first().click()
 await page.locator(".coverage").waitFor()
 await page.locator(".buy").click()
 await page.locator('.pad .gold[aria-label="Уровень 1"] svg').waitFor()
 const layers=await page.evaluate(()=>['.field canvas','.field .pad'].map(q=>Number(getComputedStyle(document.querySelector(q)).zIndex)))
 if(layers[0]>=layers[1])throw Error('Effects obscure defenders')
 await page.getByLabel('Позиция 1',{exact:true}).click()
 await click('Золото до ×8')
 for(let i=1;i<18;i++)await page.locator('.trade .go').click()
 await page.locator('.pad .radiant').getByText('×8').waitFor()
 await page.getByLabel('Закрыть',{exact:true}).click()
 // Observe actual blits, including the cached red hit strip, without adding
 // per-frame telemetry or test-only elements to the game.
 await page.evaluate(()=>{
  window.swarmFrames={walk:0,hit:0}
  const draw=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
   if(this.canvas.matches('.field canvas')&&args.length===8&&args[2]===144&&args[3]===144){
    if(image.width===2880)window.swarmFrames.walk++
    if(image.width===2304)window.swarmFrames.hit++
   }
   return draw.call(this,image,...args)
  }
 })
 await click('В бой')
 await page.waitForFunction(()=>window.swarmFrames.walk>0)
 if(await page.locator('.field .bug,.field .carapace').count())throw Error('Per-enemy DOM nodes')
 await page.getByRole('timer').waitFor({timeout:30000})
 if(await page.locator('.foot [role=timer]').count())throw Error('Timer still in footer')
 await click('Сейчас')
 await page.getByLabel('Пауза').click()
 await page.getByText(/FPS/).waitFor()
 await click('Начать заново')
 await page.getByText('Выбери место для защитницы').waitFor()
 await page.getByLabel('Пауза').click()
 await click('К карте')
 const maps=new Set()
 for(let region=0;region<8;region++){
  if(region)await page.getByLabel('Следующий регион').click()
  const src=await page.locator('.land .terrain').evaluate(async img=>{
   await img.decode()
   if(img.naturalWidth*16!==img.naturalHeight*9)throw Error('Unexpected campaign aspect ratio')
   return img.currentSrc
  })
  maps.add(src)
  const ids=await page.locator('.sigil').evaluateAll(buttons=>buttons.map(button=>{
   const {left,top,width,height}=button.getBoundingClientRect()
   if(document.elementFromPoint(left+width/2,top+height/2)?.closest('button')!==button)
    throw Error('Unreachable stage '+button.getAttribute('aria-label'))
   return Number(button.getAttribute('aria-label').split(' ')[1])
  }))
  if(ids.length!==12||ids.some((id,i)=>id!==region*12+i+1))throw Error('Wrong campaign route')
 }
 if(maps.size!==8)throw Error('Repeated campaign artwork')
 await page.getByLabel('Уровень 96 · Босс').click()
 await click('В бой')
 await page.locator('.base').first().waitFor({timeout:30000})
 await click('Быстрый бой')
 await page.waitForFunction(()=>window.swarmFrames.hit>0,null,{timeout:15000})
 await page.getByRole('timer').waitFor({timeout:30000})
}
