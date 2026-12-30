import {bundle} from './apps.mjs'
import {cpSync,mkdtempSync,rmSync,readFileSync,appendFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const game=readFileSync('dist/index.html','utf8')
// Inlining root-relative CSS URLs must consume the leading ./ in the single-file edition.
function checkStandalone(){
 const html=readFileSync('dist/standalone.html','utf8')
 assert.ok(!html.includes('assets/screen-')&&!html.includes('./data:image/webp'))
 assert.ok(html.includes('--gear-common:url(data:image/webp;base64,'))
}
checkStandalone()
// The bytes of a WebP can incidentally encode the lab port (4181) in base64.
const gameCode=game.replace(/data:image\/webp;base64,[A-Za-z0-9+/]+=*/g,'')
assert.doesNotMatch(gameCode,/idle2\.lab|Пример дня|Развитие|Лаборатория|4181|demo-task|Испытать 3 ульты|тестовые ресурсы/)
assert.doesNotMatch(readFileSync('dist-lab/index.html','utf8'),/idle2\.diary\.personal|Открыть копию|Восстановить игру|Открыть архив игры/)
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
 for(const path of ['apps/lab','modules/dungeon/Lab.vue','modules/dungeon/start.ts','modules/dungeon/journey.ts','modules/special/demo.ts','modules/special/Preview.vue','modules/special/lab.ts','modules/special/start.ts','app']){
  rmSync(root+'/src/'+path,{recursive:true})
 }
 assert.equal(await bundle('game',root)===game,true,'Game requires lab')
 console.log('Independent game and lab verified')
}finally{rmSync(root,{recursive:true,force:true})}
