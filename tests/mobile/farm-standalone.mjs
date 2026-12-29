import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import run from './farm.mjs'
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 for(const [width,height] of [[320,568],[360,800],[390,844]]){
  const page=await b.newPage({viewport:{width,height},hasTouch:true})
  page.setDefaultTimeout(7000)
  page.on('pageerror',e=>console.error(e))
  await page.goto(pathToFileURL(process.cwd()+'/dist-sandboxes/Fellaria-Farm.html').href)
  await run({page,click:name=>page.getByRole('button',{name,exact:true}).click()})
  console.log(width,height,'OK')
  await page.close()
 }
}finally{await b.close()}
