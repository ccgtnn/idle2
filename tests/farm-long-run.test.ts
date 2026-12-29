import {describe,it,expect} from 'vitest'
import {initial,step,sites,stat,used,upgrade,upgradeCost,plant,refill,buy,adopt,collect,catchTap,storeCage,ship,bestLoad,slots,craft,planRecipe,recipes,milestoneAt,type Site,type Branch,type Farm,type Basket,goods,space,orders,deliver,canSpend,contracts,contractUnlocked,startContract,shipContract,guildCargo,guildProductionPlan,finishesContract,reputation,chooseMastery,masteryPrice,hasFreeStation,setAutoSow} from '../src/modules/farm'

// Player-policy smoke tests: only legitimate gameplay commands, starting from 60 coins.
describe('extended farm progression',()=>{
 for(const mixed of [false,true])it('reaches all ten levels with '+(mixed?'mixed livestock':'chickens only'),()=>{
  const s=initial(),priority=['cart','store','well','oven','mill','dairy'] as const
  const picks:Record<Site,[Branch,Branch]>={well:['b','b'],store:['a','b'],cart:['b','a'],oven:['b','a'],mill:['a','a'],dairy:['a','a']}
  if(mixed){picks.well=['a','a'];picks.cart=['a','b'];picks.store=['b','a']}
  const target=(b:Site)=>b==='cart'?3:b==='store'||b==='well'?2:1
  const timings:Record<number,number>={}
  for(let t=0;t<24000&&sites.some(b=>s.levels[b]<9);t++){
   if(t%10===0){
    if(s.enemy)while(s.enemy)catchTap(s)
    if(s.cage)storeCage(s)
    for(const d of [...s.drops])collect(s,d.id)
    if(!s.water&&!s.refill)refill(s)
    for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<Math.min(7,s.animals.length))plant(s,a.x,a.y,false)
    if(s.wheat.length<6&&used(s)<stat(s,'store')-4)plant(s,47+(t%3)*6,45+(t%4)*4,true)
    if(s.revenue>=100&&s.animals.length<7&&s.money>=(mixed&&s.animals.length>=3?60:40)&&s.levels.cart>=1)buy(s,mixed&&s.animals.length>=3)
    if(s.revenue>=180&&!s.pets.cat&&s.money>=35)adopt(s,'cat')
    if(s.revenue>=60){
     const early=priority.filter(b=>s.levels[b]<target(b)).sort((a,b)=>s.levels[a]-s.levels[b])
     const next=early[0]??priority.filter(b=>s.levels[b]<9).sort((a,b)=>s.levels[a]-s.levels[b])[0]
     if(next&&s.money>=upgradeCost(next,s.levels[next])){
      const stage=milestoneAt(s.levels[next]+1)
      upgrade(s,next,stage==='iv'?picks[next][0]:stage==='vii'?picks[next][1]:undefined)
     }
    }
    for(const key of ['flour','cheese','pie','bread','cake']){
     const r=recipes[key]
     if(!s.jobs[r.site]&&planRecipe(s,r).ready)craft(s,key)
    }
    if(!s.trip){const load=bestLoad(s);if(slots(load))ship(s,load)}
   }
   step(s)
   const min=Math.min(...sites.map(b=>s.levels[b]))
   if(!timings[min])timings[min]=Math.round(s.tick/10)
   if(used(s)>stat(s,'store')||s.money<0)throw new Error('Economy invariant at '+s.tick)
  }
  console.log('Full farm',mixed?'mixed':'chickens','seconds',Math.round(s.tick/10),'revenue',s.revenue,'levels',s.levels,'timings',timings)
  expect(sites.every(b=>s.levels[b]===9)).toBe(true)
  if(mixed)guildRun(s)
 })
})


// Continue the actual mixed herd save, with no test money, inventory or level injection.
function guildRun(s:Farm){
 const begin=s.tick,sequence=contracts.map(c=>c.id)
 const choices:Record<Site,Branch>={well:'b',store:'b',cart:'b',oven:'a',mill:'a',dairy:'b'}
 const loadSurplus=(required:Basket)=>{
  let free=stat(s,'cart');const cargo:Basket={}
  for(const k of [...goods].reverse()){
   const n=Math.min(Math.max(0,(s.stock[k]??0)-(required[k]??0)),Math.floor(free/space(k)))
   if(n){cargo[k]=n;free-=n*space(k)}
  }
  if(slots(cargo))ship(s,cargo)
 }
 for(let t=0;t<90000;t++){
  if(t%10===0){
   if(s.enemy)while(s.enemy)catchTap(s)
   if(s.cage)storeCage(s)
   for(const d of [...s.drops])collect(s,d.id)
   if(!s.water&&!s.refill)refill(s)
   for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<Math.min(7,s.animals.length))plant(s,a.x,a.y,false)
   for(const b of sites)if(!s.masteries[b]&&s.money>=masteryPrice(b)){
    chooseMastery(s,b,choices[b])
    if(b==='well')setAutoSow(s,true)
   }
   const next=sequence.find(id=>!s.guild.receipts.some(r=>r.id===id))
   if(!s.guild.active&&next&&contractUnlocked(s,contracts.find(c=>c.id===next)!))startContract(s,next)
   if(s.guild.active){
    const plan=guildProductionPlan(s)
    if(plan.raw.wheat&&s.wheat.length<6&&used(s)<stat(s,'store')-3)plant(s,47+(t%3)*6,45+(t%4)*4,true)
    for(const k of Object.keys(plan.batches)){
     const r=recipes[k]
     if(plan.batches[r.output]&&hasFreeStation(s,r.site)&&planRecipe(s,r).ready)craft(s,k)
    }
    if(!s.trip){
     const cargo=guildCargo(s)
     if(slots(cargo)&&(finishesContract(s,cargo)||slots(cargo)>=stat(s,'cart')||used(s)>stat(s,'store')*.8||t%100===0))shipContract(s)
     else if(used(s)>stat(s,'store')*.72)loadSurplus(plan.required)
    }
   }else{
    if(s.wheat.length<6&&used(s)<stat(s,'store')-3)plant(s,47+(t%3)*6,45+(t%4)*4,true)
    if(!s.trip){
     const board=orders(s.completed,s.levels.cart)
     if(canSpend(s,board[0].cost))deliver(s,0)
     else if(used(s)>stat(s,'store')*.65||!next&&t%100===0)loadSurplus(board[0].cost)
    }
   }
  }
  step(s)
  if(used(s)>stat(s,'store')||s.money<0)throw new Error('Guild economy invariant at '+s.tick)
  if(sequence.every(id=>s.guild.receipts.some(r=>r.id===id))&&reputation(s)>=55&&sites.every(b=>s.masteries[b]))break
 }
 console.log('Guild from earned farm',Math.round((s.tick-begin)/10),'seconds',s.guild.receipts.map(r=>r.id),'rep',reputation(s),'masteries',s.masteries,'pending',s.guild.active?.id,'stock',s.stock,'plan',guildProductionPlan(s))
 expect(new Set(s.guild.receipts.map(r=>r.id)).size).toBe(9)
 expect(reputation(s)).toBeGreaterThanOrEqual(55)
 expect(sites.every(b=>!!s.masteries[b])).toBe(true)
}
