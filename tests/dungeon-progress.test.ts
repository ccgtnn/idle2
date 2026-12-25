import {expect,it} from 'vitest'
import {checkpoint,decode,encode,enter,healStep,initial,price,refresh,type Profile} from '../src/modules/dungeon/progress'
import {advance,alive,choose,draft,room,visit} from '../src/modules/dungeon/battle'
import {layout} from '../src/modules/dungeon/floors'
const t=Date.parse('2026-12-25T03:59:59+05:00')
function exit(p:Profile){return checkpoint(p,p.run!,t,true)}
it('uses one entry per portal and rejects repeated or unaffordable starts',()=>{
 let p=enter(initial(t),t,'cel',3,0)
 expect(p).toMatchObject({used:1,crystals:1000,best:3,inventory:{3:0},run:{fight:{round:2,hero:'cel'}}})
 expect(enter(p,t,'tiger',7,100)).toBe(p)
 p=exit(p)
 expect(enter(p,t,'cel',3,100)).toBe(p)
 for(const [floor,fee] of [[11,100],[1,150],[1,200],[1,250],[1,300]]){
  expect(price(p)).toBe(fee)
  p=exit(enter(p,t,'tiger',floor,fee))
 }
 expect(p.crystals).toBe(0)
 expect(enter(p,t,'cel',7,350)).toBe(p)
 expect(p.inventory[7]).toBe(1)
})
it('changes day at 04:00 Ekb, never bills a stale quote or changes an active run',()=>{
 const p=enter(initial(t),t,'tiger',1,0)
 expect(refresh(p,t+999).used).toBe(1)
 expect(refresh(p,t+1000)).toMatchObject({used:0,run:p.run})
 const a=exit(p)
 expect(enter(a,t+1000,'cel',3,100)).toBe(a)
 expect(enter(a,t+1000,'cel',3,0)).toMatchObject({crystals:1000,used:1})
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
 for(let i=0;i<20;i++){
  const restored=decode(encode(p))
  expect(restored).toEqual(p)
  let f={...restored.run!.fight,enemy:0,add:0,gold:500,ore:200}
  expect(f.round).toBe(i)
  if(room(f)>=0)f=visit(f,1)
  if(draft(f).length)f=choose(f,draft(f)[0].id)
  expect(alive(f)).toBe(false)
  const run={fight:f,board:p.run!.board}
  p=checkpoint(p,run,t)
  if(i===19){expect(checkpoint(p,run,t)).toBe(p);break}
  const fight=advance(f)
  p=checkpoint(p,{fight,board:layout(fight.round,fight.seed+fight.round,fight.seed)},t)
 }
 expect(p).toMatchObject({best:20,starts:1,wins:1,run:null,gold:500,ore:200})
})
it('refuses unrelated runs and damaged snapshots',()=>{
 const p=enter(initial(t),t,'cel',11,0)
 for(const patch of [{lab:true},{hero:'tiger' as const},{seed:999}]){
  expect(checkpoint(p,{...p.run!,fight:{...p.run!.fight,...patch}},t)).toBe(p)
 }
 expect(()=>decode(encode(p).replace('"n":7','"n":2'))).toThrow()
 expect(()=>decode('{}')).toThrow()
})
