import {describe,it,expect} from 'vitest'
import {initial,step,plant,collect,buy,adopt,upgrade,upgradeCost,milestoneAt,chooseMastery,craft,ship,setRoute,deliver,orders,canSpend,stat,used,slots,goods,recipes,planRecipe,hasFreeStation,catchTap,storeCage,refill,bestLoad,encodeSave,decodeSave,saveVersion,startContract,shipContract,reputation,contractRemaining,guildCargo,calendarProgress,seasonTicks,type Farm,type Site} from '../src/modules/farm'
import {snapshotSlot} from '../src/core/browser-snapshot'
const prefs={muted:true,wheat:true,paused:false}
function roundTrip(s:Farm){
 const text=encodeSave(s,prefs),decoded=decodeSave(text)
 if(!decoded.ok)throw Error('Cannot restore valid game at tick '+s.tick+' '+text)
 expect(decoded.data.prefs).toEqual(prefs)
 expect(encodeSave(decoded.data.farm,prefs)).toBe(text)
 return decoded.data.farm
}
const run=(s:Farm,n:number)=>{for(let i=0;i<n;i++)step(s)}
const upgradeTo=(s:Farm,b:Site,level:number)=>{
 while(s.levels[b]<level){expect(upgrade(s,b,milestoneAt(s.levels[b]+1)?'b':undefined)).toBe('')}
}
const rich=()=>{const s=initial();s.money=100000;return s}
describe('portable farm snapshots',()=>{
 it('restores an out-of-order field without losing the next save or swapping ties',()=>{
  const s=initial()
  s.drops.push({...s.drops[0],id:++s.id,expires:1},{...s.drops[0],id:++s.id,expires:1})
  const decoded=decodeSave(encodeSave(s,prefs))
  if(!decoded.ok)throw Error('Unsorted field rejected')
  const next=decoded.data.farm
  expect(next.drops.map(d=>d.id)).toEqual([2,3,1])
  step(next)
  expect(roundTrip(next).drops.map(d=>d.id)).toEqual([1])
 })
 it('rejects malformed commands before changing stock, routes or save data',()=>{
  const s=rich();upgradeTo(s,'cart',1);s.stock={egg:2}
  const before=encodeSave(s,prefs)
  for(const invalid of [{egg:1,unknown:1},{egg:1,wheat:null},{egg:1,milk:NaN},Object.create({egg:1}),null]){
   expect(ship(s,invalid)).toBeTruthy()
   expect(setRoute(s,'repeat',invalid)).toBeTruthy()
  }
  expect(setRoute(s,'invalid' as never)).toBeTruthy()
  expect(deliver(s,'constructor' as never)).toBeTruthy()
  expect(encodeSave(s,prefs)).toBe(before)
 })
 it('checks possible fixed fares across fair end and cart upgrades',()=>{
  const s=rich();s.stock={egg:3}
  s.season.active='fair';s.season.until=1
  expect(deliver(s,0)).toBe('')
  expect(s.payment).toBe(65)
  step(s);upgradeTo(s,'cart',6)
  expect(roundTrip(s).payment).toBe(65)
  for(const payment of [30,36,61,66]){
   expect(decodeSave(encodeSave({...s,payment},prefs)).ok).toBe(false)
  }
  run(s,s.trip);s.stock={egg:3};s.completed[0]=0
  expect(deliver(s,0)).toBe('')
  expect(roundTrip(s).payment).toBe(37)
 })
 it('round trips a fresh game and preserves an animal reservation reference, with identical subsequent simulation',()=>{
  const s=initial()
  plant(s,60,70,false);plant(s,60,50,true)
  step(s)
  const copy=roundTrip(s)
  for(const a of copy.animals)if(a.food)expect(copy.grass.includes(a.food as any)).toBe(true)
  run(s,600);run(copy,600)
  expect(encodeSave(copy,prefs)).toBe(encodeSave(s,prefs))
 })
 it('restores paid parallel jobs, FIFO reservations, plants, pets, weather and a contract in flight without duplicate payouts',()=>{
  const s=rich()
  for(const b of ['well','store','cart','oven','mill','dairy'] as const)upgradeTo(s,b,9)
  expect(chooseMastery(s,'store','b')).toBe('')
  expect(adopt(s,'cat')).toBe('');expect(adopt(s,'dog')).toBe('')
  // Actual ordinary order deliveries establish reputation.
  for(let i=0;i<5;i++){
   s.stock={egg:3,wheat:3};expect(deliver(s,0)).toBe('');run(s,s.trip)
  }
  expect(reputation(s)).toBe(5);expect(startContract(s,'inn')).toBe('')
  s.stock={egg:18,bread:8,cake:5,wheat:8,milk:8}
  for(let i=0;i<4;i++)expect(craft(s,'cake')).toBe('')
  expect(craft(s,'flour')).toBe('');expect(craft(s,'cheese')).toBe('')
  expect(plant(s,50,44,true)).toBe('')
  expect(shipContract(s)).toBe('')
  const before=s.money,payment=s.payment,remaining=s.trip
  expect(s.guild.active?.shipping).toBe(true)
  const copy=roundTrip(s);expect(used(copy)).toBe(used(s))
  run(s,remaining);run(copy,remaining)
  expect(copy.money).toBeGreaterThanOrEqual(before+payment);expect(copy.guild.receipts).toEqual(s.guild.receipts)
  expect(copy.guild.receipts).toHaveLength(1)
  run(s,150);run(copy,150);expect(encodeSave(copy,prefs)).toBe(encodeSave(s,prefs))
  const after=roundTrip(copy);run(after,200);run(copy,200)
  expect(encodeSave(after,prefs)).toBe(encodeSave(copy,prefs));expect(after.guild.receipts).toHaveLength(1)
 })
 it('invalid, truncated, structurally malformed and future files never produce a replacement state',()=>{
  const s=initial(),text=encodeSave(s,prefs)
  for(const raw of ['',text.slice(0,-1),'{}','[]','{"kind":"other","version":1}'])expect(decodeSave(raw)).toEqual({ok:false,reason:'invalid'})
  const future=JSON.parse(text);future.version=saveVersion+1
  expect(decodeSave(JSON.stringify(future))).toEqual({ok:false,reason:'future'})
  const corruptions=[
   (x:any)=>x.farm.money=-1,(x:any)=>x.farm.stock={egg:99999},(x:any)=>x.farm.stock={fake:5},
   (x:any)=>x.farm.levels.mill=99,(x:any)=>x.farm.levels.mill=9,(x:any)=>x.farm.jobs={oven:{output:'cheese',qty:1,ticks:1,duration:2}},
   (x:any)=>x.farm.cargo={egg:1},(x:any)=>x.farm.payment=100,(x:any)=>x.farm.guild.receipts=[{id:'inn',serial:9,bonus:105,reputation:3}],
   (x:any)=>x.farm.season.seed=0,(x:any)=>x.farm.calendar.index=4,(x:any)=>delete x.farm.gathered,(x:any)=>x.farm.animals[0].food={id:991,x:2,y:2}
  ]
  for(const mutate of corruptions){const x=JSON.parse(text);mutate(x);expect(decodeSave(JSON.stringify(x))).toEqual({ok:false,reason:'invalid'})}
 })
 it('validates real gameplay repeatedly throughout progression and a season boundary',()=>{
  const s=initial()
  for(let t=0;t<8500;t++){
   if(t%10===0){
    if(s.enemy)while(s.enemy)catchTap(s)
    if(s.cage)storeCage(s)
    for(const d of [...s.drops])collect(s,d.id)
    if(!s.water&&!s.refill)refill(s)
    for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<Math.min(7,s.animals.length))plant(s,a.x,a.y,false)
    if(s.wheat.length<6&&used(s)<stat(s,'store')-4)plant(s,47+(t%3)*6,45+(t%4)*4,true)
    if(s.revenue>=100&&s.animals.length<7&&s.money>=(s.animals.length>=3?60:40)&&s.levels.cart>=1)buy(s,s.animals.length>=3)
    if(s.revenue>=180&&!s.pets.cat&&s.money>=35)adopt(s,'cat')
    const order=['cart','store','well','oven','mill','dairy'] as const
    const next=order.filter(b=>s.levels[b]<9).sort((a,b)=>s.levels[a]-s.levels[b])[0]
    if(s.revenue>=60&&next&&s.money>=upgradeCost(next,s.levels[next]))upgrade(s,next,milestoneAt(s.levels[next]+1)?'b':undefined)
    for(const k of ['feastPie','grainMix','creamCheese','maltBread','agedCheese','butter','malt','fineFlour','bun','flour','cheese','pie','bread','cake']){
     const r=recipes[k]
     if(hasFreeStation(s,r.site)&&planRecipe(s,r).ready)craft(s,k)
    }
    if(!s.trip){const board=orders(s.completed,s.levels.cart),i=board.findIndex(o=>slots(o.cost)<=stat(s,'cart')&&canSpend(s,o.cost));if(i>=0)deliver(s,i);else{const load=bestLoad(s);if(slots(load))ship(s,load)}}
   }
   step(s)
   if(t%31===0)roundTrip(s)
  }
  expect(s.calendar.index).toBeGreaterThanOrEqual(4)
 })
})
describe('local save slot',()=>{
 const memory=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)}}}
 it('commits one whole snapshot, retains predecessor and refuses a stale tab',()=>{
  const store=memory(),a=snapshotSlot(store,'farm'),b=snapshotSlot(store,'farm')
  expect(a.write('one')).toBe('saved');expect(b.write('stale')).toBe('conflict')
  expect(a.write('two')).toBe('saved');expect(a.backup()).toBe('one')
  expect(store.getItem('farm')).toBe('two');expect(b.write('stale again')).toBe('conflict')
  const c=snapshotSlot(store,'farm');expect(c.read()).toBe('two')
  expect(c.write('three')).toBe('saved');expect(a.external()).toBe('conflict')
 })
 it('protects invalid/future snapshots, explicitly restores a backup, and does not lose old data on write failure',()=>{
  const store=memory()
  store.setItem('farm','corrupt');store.setItem('farm.backup','last good')
  const a=snapshotSlot(store,'farm');a.protect();expect(a.write('new')).toBe('protected');expect(store.getItem('farm')).toBe('corrupt')
  expect(a.write('last good',true)).toBe('saved');expect(a.backup()).toBe('last good')
  const fail=snapshotSlot({getItem:store.getItem,setItem(){throw Error('quota')}},'farm')
  expect(fail.write('failed')).toBe('unavailable');expect(store.getItem('farm')).toBe('last good')
  expect(snapshotSlot(null,'farm').write('x')).toBe('unavailable')
 })
})
