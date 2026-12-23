import {expect,it} from 'vitest'
import {weighted,simulateChests,odds,initial,draw,simulate,empty,openChest,issue,pool} from '../src/modules/summon'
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
 expect(s).toEqual({SSR:333,SR:2950,R:6717,forced:114,byHero:{cel:244,tiger:89,wolf:1457,fox:1493,cat:6717},longest:50})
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
it('uses next-draw percentages only for the matching guarantee',()=>{
 const rates=(n:number)=>(Object.keys(pool) as (keyof typeof pool)[]).map(id=>odds(id,'cel',n))
 expect(rates(48)).toEqual([1.875,.625,15,15,67.5])
 expect(rates(49)).toEqual([75,25,0,0,0])
 expect(odds('tiger','normal',49)).toBe(50)
 expect(odds('tiger','chest',49)).toBe(50)
})
it('splits the non-featured share across a growing weighted pool',()=>{
 const entries=[{id:'a',weight:1},{id:'b',weight:3},{id:'c',weight:1}]
 expect(weighted(entries).map(x=>x.percent)).toEqual([20,60,20])
 expect(weighted(entries,'a').map(x=>x.percent)).toEqual([75,18.75,6.25])
 expect(weighted([entries[0]],'a')[0].percent).toBe(100)
 expect(()=>weighted([{id:'a',weight:0}])).toThrow()
})
it('simulates chests with the real opening sequence',()=>{
 let c=empty()
 const counts={cel:0,tiger:0,wolf:0,fox:0,cat:0}
 for(let i=1;i<=100;i++){
  const opened=openChest(issue(c),i)
  counts[opened.hit.id]++
  c=opened.state
 }
 expect(simulateChests(empty().seed,100)).toEqual(counts)
 expect(counts.cel+counts.tiger).toBe(100)
})
