import {expect,it} from 'vitest'
import {enter,initial,decode,encode,checkpoint,refresh,healStep} from '../src/modules/dungeon/progress'
import {layout} from '../src/modules/dungeon/floors'
import {hint,play,playable} from '../src/modules/dungeon'

const t=1000000000
it('keeps partial regeneration across reload, combat and a change of heroine',()=>{
 const a=enter({...initial(t),hp:50},t+healStep-1000,'cel',1,0)
 const b=decode(encode(checkpoint(a,a.run!,t+2*healStep)))
 const end=t+5*healStep
 const c=checkpoint(b,b.run!,end,true)
 expect(refresh(c,end+999).hp).toBe(50)
 expect(enter(c,end+1000,'tiger',1,100).run!.fight.hp).toBe(51)
})
it('does not bank time at full health',()=>{
 const a=enter(initial(t),t+10*healStep,'cel',1,0)
 const b=checkpoint(a,{...a.run!,fight:{...a.run!.fight,hp:75}},t+11*healStep,true)
 expect(refresh(b,t+12*healStep-1).hp).toBe(75)
})
it('rejects broken clocks, costs, ranks and boards before resuming',()=>{
 const valid=enter(initial(t),t,'tiger',1,0)
 for(const patch of [{gold:-1},{charge:900},{elapsed:undefined},{elapsed:7000},{perks:{reserve:4}},{remaining:1}]){
  const p=decode(encode(valid))
  Object.assign(p.run!.fight,patch)
  expect(()=>decode(encode(p))).toThrow()
 }
 for(const patch of [{kinds:[0]},{rocks:[99]},{serial:0}]){
  const p=decode(encode(valid))
  Object.assign(p.run!.board,patch)
  expect(()=>decode(encode(p))).toThrow()
 }
})
it('keeps both bombs on route 17 floor 6 move 10 and leaves a playable board',()=>{
 let b=layout(5,64,59)
 for(let i=1;i<=10;i++){
  const [a,c]=hint(b)!
  const r=play(b,a,c)!
  if(i===10){
   expect(r.reshuffled).toBe(true)
   const bombs=r.waves.at(-1)!.after.filter(g=>g.power==='blast')
   expect(bombs).toHaveLength(2)
   for(const bomb of bombs)expect(r.state.cells).toContainEqual(bomb)
   expect(playable(r.state)).toBe(true)
  }
  b=r.state
 }
})
