import {bundle} from './apps.mjs'
import {cpSync,mkdtempSync,rmSync,readFileSync,appendFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const game=readFileSync('dist/index.html','utf8')
// The bytes of a WebP can incidentally encode the lab port (4181) in base64.
const gameCode=game.replace(/data:image\/webp;base64,[A-Za-z0-9+/]+=*/g,'')
assert.doesNotMatch(gameCode,/idle2\.lab|Пример дня|Развитие|Лаборатория|4181|demo-task/)
assert.doesNotMatch(readFileSync('dist-lab/index.html','utf8'),/idle2\.diary\.personal|Открыть копию|Восстановить игру|Открыть архив игры/)
assert(!gameCode.includes('idle2.fellaria.farm'))
if(process.env.VITE_FARM!=='off'){
 const farm=readFileSync('dist/farm.html','utf8')
 assert.equal(farm,readFileSync('dist-sandboxes/Fellaria-Farm.html','utf8'))
 assert.match(farm,/idle2\.fellaria\.farm/)
 assert.doesNotMatch(farm,/idle2\.game\.v2|idle2\.diary\.personal|idle2\.lab\./)
}
const root=mkdtempSync(resolve('.isolation-'))
try{
 cpSync('src',root+'/src',{recursive:true})
 // Vite skips tsconfig under node_modules. Use the same class-field semantics in both builds.
 cpSync('tsconfig.json',root+'/tsconfig.json')
 cpSync('art',root+'/art',{recursive:true})
 const entry=mode=>root+'/src/apps/'+mode+'/main.ts'
 appendFileSync(entry('lab'),"\ndocument.title='Changed lab'\n")
 assert.equal(await bundle('game',root)===game,true,'Lab change altered game')
 appendFileSync(entry('lab'),"\nimport '../../modules/special/personal'\n")
 await assert.rejects(bundle('lab',root),/Forbidden dependency/)
 appendFileSync(entry('game'),"\nimport '../lab/main'\n")
 await assert.rejects(bundle('game',root),/Forbidden dependency/)
 cpSync('src/apps/game/main.ts',entry('game'))
 for(const path of ['apps/lab','modules/special/demo.ts','modules/special/Preview.vue','modules/special/lab.ts','modules/special/start.ts','app']){
  rmSync(root+'/src/'+path,{recursive:true})
 }
 assert.equal(await bundle('game',root)===game,true,'Game requires lab')
 console.log('Independent game and lab verified')
}finally{rmSync(root,{recursive:true,force:true})}
