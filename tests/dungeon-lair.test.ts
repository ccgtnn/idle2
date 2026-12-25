import {expect,it} from 'vitest'
import {begin,advance,choose,draft,damage,resolveWave,tick,cast,foes,room,visit} from '../src/modules/dungeon/battle'
import {layout} from '../src/modules/dungeon/floors'
import {checkpoint,decode,encode,enter,initial} from '../src/modules/dungeon/progress'
const triple=(kind:number)=>({before:[0,1,2].map(id=>({id,kind})),removed:[0,1,2]})
it('protects old progress but requires an upgrade after the old boss',()=>{
 const f={...begin(19,'solo'),enemy:0,hp:76,gold:245,ore:143}
 expect(advance(f)).toBe(f)
 expect(draft(f)).toHaveLength(3)
 const next=advance(choose(f,draft(f)[0].id))
 expect(next).toMatchObject({round:20,hero:'solo',gold:245,ore:143,rule:'web'})
 expect(layout(20,63,43).rocks).toHaveLength(4)
})
it('warns before a venom strike, clears it on hearts and consumes it once',()=>{
 const f=begin(21,'cel'),t=foes[21].period
 const poisoned=tick(f,2*t)
 expect(poisoned.venom).toBe(true)
 expect(damage(poisoned)).toBe(15)
 const cured=resolveWave(poisoned,triple(2))
 expect(damage(cured)).toBe(7)
 expect(tick(poisoned,t)).toMatchObject({venom:false,hp:poisoned.hp-15})
 expect(tick({...poisoned,freeze:4000},4000)).toMatchObject({venom:true,elapsed:0})
})
it('removes shell before sword damage and restores it every third strike',()=>{
 const f=begin(22,'tiger')
 expect(f.ward).toBe(16)
 const mixed={before:[5,5,5,0,0,0].map((kind,id)=>({id,kind})),removed:[0,1,2,3,4,5]}
 const hit=resolveWave(f,mixed)
 expect(hit).toMatchObject({enemy:f.enemy-11,ward:0})
 expect(tick(hit,foes[22].period*3).ward).toBe(16)
})
it('keeps venom across reload and resolves the queen only after her helper falls',()=>{
 const t=1797997320000,p=enter(initial(t),t,'cel',1,0)
 const fight=tick(begin(29,'cel',43),8000)
 const run={fight,board:layout(29,72,43)}
 const q=decode(encode(checkpoint(p,run,t)))
 expect(q.run?.fight.venom).toBe(true)
 const summoned=cast({...fight,enemy:100,charge:27})
 expect(summoned.add).toBe(24)
 const boss=cast({...summoned,enemy:24})
 expect(checkpoint(q,{...run,fight:boss},t).wins).toBe(0)
 expect(checkpoint(q,{...run,fight:cast(boss)},t)).toMatchObject({wins:1,run:null,best:30})
})
it('solo runs can clear every new room and finish',()=>{
 let f=begin(20,'solo',44)
 for(let i=20;i<30;i++){
  expect(f.round).toBe(i)
  f={...f,enemy:0,add:0}
  if(room(f)>=0)f=visit(f,room(f)===0?0:1)
  if(draft(f).length)f=choose(f,draft(f)[0].id)
  f=advance(f)
 }
 expect(f.round).toBe(29)
})
