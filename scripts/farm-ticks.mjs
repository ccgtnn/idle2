// node scripts/farm-ticks.mjs <old checkout> [new checkout]
// Only logic and Vue state access. Run separately from browser benchmarks.
import {build} from 'esbuild'
import {reactive,shallowReactive} from 'vue'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [oldDir,newDir='.']=process.argv.slice(2)
assert(oldDir,'Provide a baseline checkout')
async function load(dir){
 const file=resolve(dir,'src/modules/farm/index.ts')
 const result=await build({entryPoints:[file],write:false,bundle:true,platform:'node',format:'esm'})
 return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
}
const versions=[await load(oldDir),await load(newDir)]
const fixture=readFileSync('tests/fixtures/farm-v0327.json','utf8')
const prefs={paused:false,wheat:false,muted:true}
function game(m,mode){
 const s=mode==='advanced'?m.decodeSave(fixture).data.farm:m.initial(mode==='campaign')
 if(mode==='orders'){
  s.money=1000000
  for(const b of ['store','cart','well'])for(let i=1;i<=9;i++)assert.equal(m.upgrade(s,b,m.milestoneAt(i)?'a':undefined),'')
  assert.equal(m.setRoute(s,'orders'),'')
  assert.equal(m.setIrrigation(s,true),'')
 }
 return s
}
function input(m,s,n){
 if(n%10)return
 while(s.enemy)m.catchTap(s)
 if(s.cage)m.storeCage(s)
 for(const d of [...s.drops])m.collect(s,d.id)
 if(!s.water&&!s.refill)m.refill(s)
 if(!s.irrigation)for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<5)m.plant(s,a.x,a.y,false)
 if(s.wheat.length<4&&s.water>1)m.plant(s,42+n%19,40+n%23,true)
 if(!s.trip&&s.route.kind==='off'){
  const b=s.guild.active?m.guildCargo(s):m.bestLoad(s)
  if(m.slots(b))s.guild.active?m.shipContract(s):m.ship(s,b)
 }
}
const modes=['fresh','campaign','advanced','orders']
for(const mode of modes){
 const states=versions.map(m=>game(m,mode))
 for(let i=0;i<2400;i++){
  const frames=versions.map((m,j)=>{
   const s=states[j],events=[]
   input(m,s,i)
   const text=m.step(s,events),snapshot=m.encodeSave(s,prefs)
   if(i%300===299){
    const restored=m.decodeSave(snapshot)
    assert(restored.ok,mode+' restore at '+i)
    states[j]=restored.data.farm
   }
   // Compare the payload across schema versions after checking the real save above.
   return JSON.stringify([text,events,{...JSON.parse(snapshot),version:0}])
  })
  assert.equal(frames[1],frames[0],mode+' diverged at '+i)
 }
 console.log(mode,'2400 steps, events, messages and snapshots matched, 8 reloads per version')
}
for(const mode of modes){
 const results=[[],[]],n=1000
 for(let round=-2;round<7;round++)for(const j of round%2?[1,0]:[0,1]){
  const m=versions[j],raw=game(m,mode)
  raw.animals=shallowReactive(raw.animals)
  const s=reactive(raw),events=[]
  let elapsed=0
  for(let i=0;i<n;i++){
   input(m,s,i);events.length=0
   const start=performance.now()
   m.step(s,events)
   elapsed+=performance.now()-start
  }
  if(round>=0)results[j].push(elapsed)
 }
 const medians=results.map(list=>list.sort((a,b)=>a-b)[3])
 console.log(mode,n,'Vue steps, median ms',...medians.map(t=>t.toFixed(2)),(100*(medians[1]/medians[0]-1)).toFixed(1)+'%')
}
