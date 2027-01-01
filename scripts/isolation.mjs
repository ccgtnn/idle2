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
assert.doesNotMatch(gameCode,/idle2\.cards\.|assets\/cards-art\/|Демонстрационная коллекция/)
assert.doesNotMatch(readFileSync('dist-lab/index.html','utf8'),/idle2\.cards\.|assets\/cards-art\//)
assert.match(readFileSync('dist/cards.html','utf8'),/assets\/cards-art\//)
assert.doesNotMatch(readFileSync('dist/sw.js','utf8').split("self.addEventListener('install'")[0],/assets\/cards-art\//)
assert.doesNotMatch(gameCode,/idle2\.lab|Пример дня|Развитие|Лаборатория|4181|demo-task|Испытать 3 ульты|тестовые ресурсы/)
assert.doesNotMatch(readFileSync('dist-lab/index.html','utf8'),/idle2\.diary\.personal|Открыть копию|Восстановить игру|Открыть архив игры/)
for(const entry of [gameCode,readFileSync('dist-lab/index.html','utf8')])assert.doesNotMatch(entry,/idle2\.forest-lights\.|Корни Древня/)
const forest=readFileSync('dist/forest-lights.html','utf8')
assert.match(forest,/idle2\.forest-lights\.play\./)
assert.doesNotMatch(forest,/indexedDB|idle2\.cards\.|idle2\.diary|<script[^>]+src=/)
assert.doesNotMatch(readFileSync('dist/sw.js','utf8').split("self.addEventListener('install'")[0],/forest-lights/)
const gardenKeys=/idle2\.(game|fellaria)\.(alchemy|practice)\./
assert.doesNotMatch(gameCode,gardenKeys)
assert.doesNotMatch(readFileSync('dist-lab/index.html','utf8'),gardenKeys)
if(process.env.VITE_GARDEN!=='off'){
 const garden=readFileSync('dist/garden.html','utf8')
 assert.match(garden,/idle2\.game\.alchemy\.v1/)
 assert.doesNotMatch(garden,/idle2\.diary\.personal|idle2\.game\.v2|idle2\.lab\.|Получить 12 порций/)
 assert.match(gameCode,/garden\.html/)
}else assert.doesNotMatch(gameCode,/garden\.html/)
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
 for(const path of ['apps/forest-lights','modules/forest-lights','apps/lab','modules/garden','modules/cards','apps/cards/main.ts','apps/cards/progress.ts','apps/cards/deck-storage.ts','modules/dungeon/Lab.vue','modules/dungeon/start.ts','modules/dungeon/journey.ts','modules/special/demo.ts','modules/special/Preview.vue','modules/special/lab.ts','modules/special/start.ts','app']){
  rmSync(root+'/src/'+path,{recursive:true})
 }
 rmSync(root+'/art/garden',{recursive:true})
 rmSync(root+'/art/cards',{recursive:true})
 assert.equal(await bundle('game',root)===game,true,'Game requires lab, garden or cards')
 console.log('Independent game and lab verified')
}finally{rmSync(root,{recursive:true,force:true})}
