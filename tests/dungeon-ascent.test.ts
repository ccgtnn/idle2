import {it,expect} from 'vitest'
import {rankOf,train} from '../src/modules/dungeon/ascent'
import {checkpoint,enter,initial,decode,encode} from '../src/modules/dungeon/progress'
import {advance,begin,resolveWave} from '../src/modules/dungeon/battle'
import {biomes,foes} from '../src/modules/dungeon/floors'
const t=1797997320000
it('ten regions, with a boss every ten floors',()=>{
 expect(biomes).toHaveLength(10)
 expect(foes.filter(f=>f.king)).toHaveLength(10)
 expect(new Set(foes.map(f=>f.name)).size).toBe(100)
})
it('keeps cleared floors on defeat and caps first clears across retries',()=>{
 const p=enter({...initial(t),xp:7},t,'solo',1,0)
 const run=p.run!
 const end=checkpoint(p,{...run,fight:{...run.fight,round:4,hp:0}},t)
 expect(end.xp).toBe(11)
 const retry=enter({...decode(encode(end)),hp:100},t,'solo',1,100)
 expect(retry.run!.fight.rank).toBe(1)
 const second=checkpoint(retry,{...retry.run!,fight:{...retry.run!.fight,round:12,hp:0}},t)
 expect(second.xp).toBe(17)
 expect(train(1198,0,100)).toBe(1200)
 expect(rankOf(1199)).toBe(119)
 expect(()=>decode(encode({...p,xp:11}))).toThrow()
 const fresh=enter({...second,hp:100},t+86400000,'solo',1,0)
 expect(checkpoint(fresh,{...fresh.run!,fight:{...fresh.run!.fight,enemy:0}},t+86400000,true).xp).toBe(18)
})
it('keeps the rank for the run and boosts damage without multiplying currency',()=>{
 const s=advance({...begin(),rank:50,enemy:0})
 const w={before:[0,1,2].map(id=>({kind:0,id})),removed:[0,1,2]}
 expect(s.rank).toBe(50)
 expect(resolveWave(s,w).enemy).toBe(s.enemy-24)
 expect(resolveWave({...s,rank:0},w).enemy).toBe(s.enemy-12)
})
