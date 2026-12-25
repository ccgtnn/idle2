import {it,expect} from 'vitest'
import {foes,layout,helper} from '../src/modules/dungeon/floors'
import {begin,advance,tick,switchTarget,resolveWave,cast,alive} from '../src/modules/dungeon/battle'
import {hint,play} from '../src/modules/dungeon/index'
const swords={before:[0,1,2].map(id=>({kind:0,id})),removed:[0,1,2]}
it('all hundred layouts have a legal opening and intended palette',()=>{
 expect(foes.length).toBe(100)
 for(let i=0;i<100;i++)for(let seed=0;seed<20;seed++){
  const s=layout(i,seed),[a,b]=hint(s)!
  expect(s.kinds.length).toBe(i<2?4:i<6?5:6)
  expect(play(s,a,b)).toBeDefined()
 }
})
it('locks swaps on stones and clears them by adjacent hits',()=>{
 let s=layout(3,44)
 expect(play(s,14,13)).toBeUndefined()
 for(let i=0;i<100&&s.rocks.length===4;i++){
  const [a,b]=hint(s)!
  s=play(s,a,b)!.state
 }
 expect(s.rocks.length).toBeLessThan(4)
})
it('enemy shield absorbs damage and regenerates',()=>{
 const s=resolveWave(begin(4),swords)
 expect(s.ward).toBe(0)
 expect(s.enemy).toBe(84)
 expect(tick(s,10400).ward).toBe(12)
})
it('independent clocks, target change and no early win',()=>{
 const s=begin(5)
 expect(tick(s,5700)).toMatchObject({hp:89,strikes:1,addStrikes:1})
 expect(tick(tick(s,4500),7500)).toEqual(tick(s,12000))
 const cut=resolveWave(switchTarget(s),swords)
 expect(cut.add).toBe(helper.hp-12)
 expect(cut.enemy).toBe(s.enemy)
 const last=resolveWave({...s,enemy:12},swords)
 expect(last.targetAdd).toBe(true)
 expect(advance(last)).toBe(last)
 expect(tick(last,5700).hp).toBe(95)
})
it('opens chest once and retrieves stolen loot',()=>{
 const s=tick({...begin(7),gold:9},4100)
 expect(s.gold).toBe(6)
 const w={before:Array.from({length:25},(_,id)=>({id,kind:1})),removed:[24]}
 expect(resolveWave(resolveWave(s,w),w)).toMatchObject({gold:29,chest:false})
})
it('times out on 60s and never attacks after clear',()=>{
 const s={...begin(8),armor:30,hp:100,remaining:60000}
 const halfway=tick(s,30000)
 const healed={...halfway,hp:100,armor:30}
 expect(tick(healed,29999).remaining).toBe(1)
 expect(tick(healed,30000).hp).toBe(0)
 const won={...s,enemy:0}
 expect(tick(won,65000)).toBe(won)
})
it('summons once at half hp, casts on selected enemy',()=>{
 const s=resolveWave({...begin(9),enemy:72,charge:9},swords)
 expect(s.add).toBe(24)
 const cut=cast(switchTarget(s))
 expect(cut).toMatchObject({enemy:60,add:0,targetAdd:false})
 expect(resolveWave(cut,swords).add).toBe(0)
 expect(alive({...cut,enemy:0})).toBe(false)
 expect(cast({...begin(0),charge:9}).enemy).toBe(36)
})
it('protects all previous floors from theft',()=>{
 const s=advance({...begin(6),enemy:0,gold:77})
 expect(tick({...s,gold:78},8200)).toMatchObject({stolen:1,gold:77})
})
