// Usage: node scripts/farm-profile.mjs <old checkout> [new checkout]
// Local CPU timings are diagnostic only. Semantic differences fail the run.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
async function rules(dir){
 const bundle=await build({entryPoints:[resolve(dir,'src/modules/farm/index.ts')],bundle:true,write:false,platform:'node',format:'esm'})
 return import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
}
const [before,after]=process.argv.slice(2)
assert(before,'Provide a baseline checkout')
const a=await rules(before),b=await rules(after??'.')
let seed=193
const random=n=>{seed=seed*16807%2147483647;return seed%n}
function stock(level){
 const s=a.initial()
 s.levels.cart=level;s.levels.store=9
 s.paths.store={iv:'a',vii:'b'}
 if(level>=3)s.paths.cart={iv:random(2)?'a':'b',...(level>=6?{vii:random(2)?'a':'b'}:{})}
 return s
}
for(let i=0;i<2000;i++){
 const s=stock(i%10)
 let room=a.stat(s,'store')
 for(const k of a.goods){
  const qty=Math.min(random(7),Math.floor(room/a.space(k)))
  if(qty)s.stock[k]=qty
  room-=qty*a.space(k)
 }
 if(random(2))s.season.active='fair'
 if(random(2))s.special={pinned:a.specialIds[random(a.specialIds.length)],shipping:null,done:{}}
 assert.equal(JSON.stringify(b.bestLoad(s)),JSON.stringify(a.bestLoad(s)),'load '+i)
 assert.equal(b.used(s),a.used(s))
 for(const recipe of Object.values(a.recipes))assert.deepEqual(b.planRecipe(s,recipe),a.planRecipe(s,recipe))
}
console.log('Matched 2000 stocks, cart levels, prices and reservations with',Object.keys(a.recipes).length,'recipe plans each')
const s=stock(9)
for(const k of a.goods)s.stock[k]=3
assert(a.used(s)<=a.stat(s,'store'))
const early=a.initial();early.stock={egg:3,wheat:4}
console.log('Late storage',a.used(s),'of',a.stat(s,'store'),'cart capacity',a.stat(s,'cart'))
const recipes=Object.values(a.recipes)
let checksum=0
function run(name,count,operation){
 const samples=[[],[]]
 for(let i=-2;i<7;i++)for(const j of i%2?[1,0]:[0,1]){
  const m=j?b:a
  const start=performance.now()
  for(let k=0;k<count;k++)checksum+=operation(m,k)
  if(i>=0)samples[j].push(performance.now()-start)
 }
 const [oldMs,newMs]=samples.map(t=>t.sort((x,y)=>x-y)[3])
 console.log(name,count,oldMs.toFixed(2),newMs.toFixed(2),'ms', (oldMs/newMs).toFixed(2)+'x')
}
run('bestLoad/early',10000,m=>m.bestLoad(early).egg??0)
run('bestLoad/late',500,m=>m.bestLoad(s).honeyTart??0)
run('planRecipe',30000,(m,i)=>m.planRecipe(s,recipes[i%recipes.length]).qty)
run('used/early',50000,m=>m.used(early))
run('nextJob/idle',200000,m=>Number(!!m.nextJob(s,'mill')))
console.log('Checksum',checksum)
