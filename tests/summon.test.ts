import {expect,it} from 'vitest'
import {odds,initial,draw,simulate,empty,openChest,issue,pool} from '../src/modules/summon'
it('carries pity only within a family and resets on SSR',()=>{
 const c=draw(initial(1),'cel',49).cursor
 expect(c.featured).toBe(49)
 const normal=draw(c,'normal',1)
 expect(normal.cursor.featured).toBe(49)
 const next=draw(normal.cursor,'tiger',1)
 expect(next.hits[0].forced).toBe(true)
 expect(pool[next.hits[0].id].rank).toBe('SSR')
 expect(next.cursor.featured).toBe(0)
 expect(draw(initial(),'cel',10).cursor.featured).toBe(0)
})
it('replays a chest receipt without granting twice or advancing the stream',()=>{
 const c=issue(issue(empty()))
 const first=openChest(c,1),second=openChest(first.state,2)
 const replay=openChest(second.state,1)
 expect(replay.state).toBe(second.state)
 expect(replay.hit).toEqual(first.hit)
 expect(replay.repeated).toBe(true)
 expect(()=>openChest(c,3)).toThrow()
})
it('matches 10 singles even across forced pulls',()=>{
 for(const banner of ['normal','cel','tiger'] as const)for(let i=0;i<50;i++){
  let c={seed:i,normal:i,featured:i}
  const batch=draw(c,banner,10)
  for(const hit of batch.hits){
   const single=draw(c,banner,1)
   expect(single.hits[0]).toEqual(hit)
   c=single.cursor
  }
  expect(c).toEqual(batch.cursor)
 }
})
it('simulates real repeatable draws without consuming progress',()=>{
 const c=Object.freeze(initial())
 const s=simulate(c,'cel',10000)
 expect(s).toEqual({SSR:333,SR:2950,R:6717,forced:114,cel:244,tiger:89,longest:50})
 expect(c).toEqual(initial())
 for(const count of [0,1.5,10001,NaN])expect(()=>draw(c,'normal',count)).toThrow()
 expect(()=>draw({...c,normal:50},'normal',1)).toThrow()
})
it('exposes normalized rates for each source',()=>{
 for(const b of ['normal','cel','tiger','chest'] as const){
  const total=(Object.keys(pool) as (keyof typeof pool)[]).reduce((sum,id)=>sum+odds(id,b),0)
  expect(total).toBe(100)
 }
 expect(odds('cel','cel')).toBe(1.875)
 expect(odds('cel','tiger')).toBe(.625)
 expect(odds('wolf','chest')).toBe(0)
})
