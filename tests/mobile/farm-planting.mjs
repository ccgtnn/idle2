import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height] of [[320,568],[390,844],[1200,800]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true})
  await ctx.addInitScript(()=>localStorage.setItem('idle2.fellaria.effects.v1','css'))
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await page.goto(pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Farm.html').href)
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+300))
  const box=await page.locator('main').boundingBox()
  const at=(x,y)=>({x:box.x+box.width*x/100,y:box.y+box.height*y/100})
  const tap=async(x,y)=>{const p=at(x,y);await page.mouse.click(p.x,p.y)}
  const grass=()=>page.locator('.sprout').count()
  const water=async()=>Number((await page.locator('.site-well small').innerText()).split('/')[0])
  const hint=()=>page.locator('#hint').innerText()
  const start=await grass(),p=at(50,50)
  assert.equal(await water(),5)
  await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+10,p.y);await page.mouse.up()
  assert.equal(await grass(),start+1);assert.equal(await water(),4);assert.match(await hint(),/Трава посажена/)
  // A real touch gesture with small wobble still plants on a nearby free spot.
  const cdp=await ctx.newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x+15,y:p.y}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  assert.equal(await grass(),start+2);assert.equal(await water(),3);assert.match(await hint(),/Трава посажена рядом/)
  const positions=await page.locator('.sprout').evaluateAll(nodes=>nodes.map(n=>n.style.left+':'+n.style.top))
  assert.equal(new Set(positions).size,positions.length)
  await tap(50,82)
  assert.equal(await grass(),start+3);assert.equal(await water(),2);assert.match(await hint(),/Трава посажена рядом/)
  // An actual swipe across empty field must not water it.
  const a=at(40,42),b=at(60,42)
  await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:4});await page.mouse.up()
  assert.equal(await grass(),start+3);assert.equal(await water(),2)
  await page.getByRole('button',{name:'Яйца',exact:true}).click()
  assert.equal(await page.locator('.drop').count(),0);assert.equal(await water(),2)
  await page.getByRole('button',{name:'Полив',exact:true}).click()
  await tap(60,65)
  assert.equal(await page.locator('.crop').count(),1);assert.equal(await water(),1);assert.match(await hint(),/Пшеница посеяна/)
  await page.getByRole('button',{name:'Пшеница',exact:true}).click()
  await tap(45,42)
  assert.equal(await water(),0);assert.equal(await grass(),start+4)
  await tap(50,45)
  assert.equal(await grass(),start+4);assert.match(await hint(),/Набери воду/)
  assert.deepEqual(errors,[])
  console.log('Planting UI',width,height,'OK')
  await ctx.close()
 }
}finally{await browser.close()}
