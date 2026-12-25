import {bundle} from './apps.mjs'
import {cpSync,mkdtempSync,rmSync,readFileSync,appendFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const game=readFileSync('dist/index.html','utf8')
assert.doesNotMatch(game,/idle2\.lab|Пример дня|Развитие|Лаборатория|4181|demo-task|Испытать 3 ульты|тестовые ресурсы/)
assert.doesNotMatch(readFileSync('dist-lab/index.html','utf8'),/idle2\.diary\.personal|Открыть копию|Восстановить игру|Открыть архив игры/)
const root=mkdtempSync(resolve('node_modules','fellaria-'))
try{
 cpSync('src',root+'/src',{recursive:true})
 cpSync('art',root+'/art',{recursive:true})
 const entry=mode=>root+'/src/apps/'+mode+'/main.ts'
 appendFileSync(entry('lab'),"\ndocument.title='Changed lab'\n")
 assert.equal(await bundle('game',root)===game,true,'Lab change altered game')
 appendFileSync(entry('lab'),"\nimport '../../modules/special/personal'\n")
 await assert.rejects(bundle('lab',root),/Forbidden dependency/)
 appendFileSync(entry('game'),"\nimport '../lab/main'\n")
 await assert.rejects(bundle('game',root),/Forbidden dependency/)
 cpSync('src/apps/game/main.ts',entry('game'))
 for(const path of ['apps/lab','modules/dungeon/Lab.vue','modules/dungeon/start.ts','modules/dungeon/journey.ts','modules/special/demo.ts','modules/special/Preview.vue','modules/special/lab.ts','modules/special/start.ts','app']){
  rmSync(root+'/src/'+path,{recursive:true})
 }
 assert.equal(await bundle('game',root)===game,true,'Game requires lab')
 console.log('Independent game and lab verified')
}finally{rmSync(root,{recursive:true,force:true})}
