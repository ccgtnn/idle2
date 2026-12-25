import {expect,it} from 'vitest'
import {checkpoint,decode,encode,enter,healStep,initial,price,refresh,type Profile} from '../src/modules/dungeon/progress'
import {advance,alive,choose,draft,room,visit} from '../src/modules/dungeon/battle'
import {layout} from '../src/modules/dungeon/floors'
const t=Date.parse('2026-12-25T03:59:59+05:00')
function exit(p:Profile){return checkpoint(p,p.run!,t,true)}
it('requires a reached floor and spends only a portal even with no crystals',()=>{
 const fresh=initial(t)
 expect(enter(fresh,t,'cel',3,0)).toBe(fresh)
 let p=enter({...fresh,best:11},t,'cel',3,0)
 expect(p).toMatchObject({used:0,starts:1,crystals:1000,best:11,inventory:{3:0},run:{fight:{round:2,hero:'cel',gold:0,ore:0}}})
 expect(enter(p,t,'tiger',7,0)).toBe(p)
 p=exit(p)
 expect(enter(p,t,'cel',3,0)).toBe(p)
 for(const fee of [0,100,150,200,250,300]){
  expect(price(p)).toBe(fee)
  p=exit(enter(p,t,'tiger',1,fee))
 }
 expect(p.crystals).toBe(0)
 expect(enter(p,t,'cel',1,350)).toBe(p)
 expect(enter(p,t,'cel',7,350)).toBe(p)
 expect(enter({...p,hp:0},t,'cel',7,0).inventory[7]).toBe(1)
 const next=enter(p,t,'cel',7,0)
 expect(next.inventory[7]).toBe(0)
 expect(price(next)).toBe(350)
})
it('changes day at 04:00 Ekb, never bills a stale quote or changes an active run',()=>{
 const p=enter(initial(t),t,'tiger',1,0)
 expect(refresh(p,t+999).used).toBe(1)
 expect(refresh(p,t+1000)).toMatchObject({used:0,run:p.run})
 const a=exit(p)
 expect(enter(a,t+1000,'cel',1,100)).toBe(a)
 expect(enter(a,t+1000,'cel',1,0)).toMatchObject({crystals:1000,used:1})
})
it('heals outside combat only, one point per six minutes, without losing fractions',()=>{
 const a=enter(initial(t),t,'cel',1,0)
 const p=checkpoint(a,{...a.run!,fight:{...a.run!.fight,hp:0}},t)
 expect(enter(p,t,'cel',1,100)).toBe(p)
 expect(refresh(p,t+healStep-1).hp).toBe(0)
 expect(refresh(refresh(p,t+healStep*1.7),t+healStep*2).hp).toBe(2)
 expect(refresh(p,t+100*healStep).hp).toBe(100)
 const next=enter(p,t+healStep,'cel',1,0)
 expect(refresh(next,t+200*healStep).run!.fight.hp).toBe(1)
})
it('restores all floors, choices, board and timers and credits a win just once',()=>{
 let p=enter(initial(t),t,'tiger',1,0)
 for(let i=0;i<100;i++){
  const restored=decode(encode(p))
  expect(restored).toEqual(p)
  let f={...restored.run!.fight,enemy:0,add:0,gold:500,ore:200}
  expect(f.round).toBe(i)
  if(room(f)>=0)f=visit(f,room(f)===0?0:1)
  if(draft(f).length)f=choose(f,draft(f)[0].id)
  expect(alive(f)).toBe(false)
  const run={fight:f,board:p.run!.board}
  p=checkpoint(p,run,t)
  if(i===99){expect(checkpoint(p,run,t)).toBe(p);break}
  const fight=advance(f)
  p=checkpoint(p,{fight,board:layout(fight.round,fight.seed+fight.round,fight.seed)},t)
 }
 expect(p).toMatchObject({best:100,starts:1,wins:1,run:null,gold:500,ore:200})
})
it('refuses unrelated runs and damaged snapshots',()=>{
 const p=enter({...initial(t),best:11},t,'cel',11,0)
 for(const patch of [{lab:true},{hero:'tiger' as const},{seed:999}]){
  expect(checkpoint(p,{...p.run!,fight:{...p.run!.fight,...patch}},t)).toBe(p)
 }
 expect(()=>decode(encode(p).replace('"n":7','"n":2'))).toThrow()
 expect(()=>decode('{}')).toThrow()
})
it('pays only cleared floors once on death or retreat, even after reload',()=>{
 const p=enter(initial(t),t,'cel',1,0)
 const won={...p.run!.fight,enemy:0,gold:32,ore:16}
 const second={fight:advance(won),board:layout(1,44,43)}
 const saved=decode(encode(checkpoint(p,second,t)))
 for(const abandon of [true,false]){
  const run={...second,fight:{...second.fight,hp:abandon?60:0,gold:50,ore:30}}
  const end=checkpoint(saved,run,t,abandon)
  expect(end).toMatchObject({gold:32,ore:16,run:null,hp:abandon?60:0})
  expect(checkpoint(end,run,t,abandon)).toBe(end)
 }
 expect(checkpoint(p,{...p.run!,fight:won},t,true)).toMatchObject({gold:32,ore:16})
})
it('protects an old bag once, never the new unfinished loot',()=>{
 const p=enter(initial(t),t,'cel',1,0)
 const old=JSON.parse(encode(p))
 Object.assign(old.run.fight,{gold:31,ore:4})
 delete old.run.fight.bankedOre
 const a=decode(JSON.stringify(old))
 a.run!.fight.gold+=5
 a.run!.fight.ore+=7
 expect(exit(decode(encode(a)))).toMatchObject({gold:31,ore:4})
})
it('does not refund merchant expenses after leaving the next room',()=>{
 const p=enter({...initial(t),best:11},t,'tiger',11,0)
 const f=advance({...p.run!.fight,enemy:0,gold:50,ore:50,visited:true})
 const bought=visit({...f,enemy:0,add:0},0)
 expect(bought).toMatchObject({gold:50,ore:20})
 const run={fight:bought,board:layout(11,54,43)}
 const q=decode(encode(checkpoint(p,run,t)))
 const next=advance(q.run!.fight)
 expect(checkpoint(q,{fight:next,board:layout(12,55,43)},t,true)).toMatchObject({gold:50,ore:20})
})
