import {expect,it} from 'vitest'
import {chestDraw,heroes,featured,weighted,simulateChests,odds,initial,draw,simulate,empty,openChest,issue,pool} from '../src/modules/summon'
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
 expect(s).toMatchObject({SSR:333,SR:2950,R:6717,forced:114,longest:50})
 expect(s).toEqual(simulate(c,'cel',10000))
 expect(Object.values(s.byHero).reduce((a,b)=>a+b,0)).toBe(10000)
 expect(c).toEqual(initial())
 for(const count of [0,1.5,10001,NaN])expect(()=>draw(c,'normal',count)).toThrow()
 expect(()=>draw({...c,normal:50},'normal',1)).toThrow()
})
it('exposes normalized rates for each source',()=>{
 for(const b of ['normal','cel','tiger','chest'] as const){
  const total=(Object.keys(pool) as (keyof typeof pool)[]).reduce((sum,id)=>sum+odds(id,b),0)
  expect(total).toBeCloseTo(100,10)
 }
 expect(odds('cel','cel')).toBe(1.875)
 expect(odds('cel','tiger')).toBeCloseTo(.625/49,10)
 expect(odds('wolf','chest')).toBe(0)
})
it('uses next-draw percentages only for the matching guarantee',()=>{
 const rates=(n:number)=>(Object.keys(pool) as (keyof typeof pool)[]).map(id=>odds(id,'cel',n))
 expect(featured).toHaveLength(50)
 expect(rates(48)).toHaveLength(70)
 expect(rates(49).filter(Boolean)).toHaveLength(50)
 for(const h of featured){
  expect(odds(h,h,49)).toBe(75)
  expect(odds(h,'normal',49)).toBe(2)
  expect(odds(h,'chest')).toBe(2)
 }
 expect(odds('wolf','chest_sr')).toBeCloseTo(100/12)
 expect(odds('cat','normal')).toBe(67.5/8)
 expect(odds('fox','normal')).toBeCloseTo(30/12)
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
 const counts=Object.fromEntries(heroes.map(id=>[id,0]))
 for(let i=1;i<=100;i++){
  const opened=openChest(issue(c),i)
  counts[opened.hit.id]++
  c=opened.state
 }
 expect(simulateChests(empty().seed,100)).toEqual(counts)
 expect(featured.reduce((n,id)=>n+counts[id],0)).toBe(100)
})

it('covers the complete album, featured pity and both chest pools',()=>{
 expect(heroes).toHaveLength(70)
 const all=draw(initial(42),'normal',10000)
 expect(new Set(all.hits.map(x=>x.id))).toEqual(new Set(heroes))
 for(const h of featured){
  const {cursor,hits}=draw({seed:73,normal:45,featured:49},h,1)
  expect(hits[0].forced).toBe(true)
  expect(cursor).toMatchObject({normal:45,featured:0})
  expect(heroes.reduce((sum,id)=>sum+odds(id,h),0)).toBeCloseTo(100,10)
 }
 for(const rank of ['SR','SSR'] as const){
  let seed=21
  const found=new Set()
  for(let i=0;i<1500;i++){
   const chest=chestDraw(seed,rank)
   found.add(chest.hit.id)
   seed=chest.next
  }
  expect(found).toEqual(new Set(heroes.filter(id=>pool[id].rank===rank)))
 }
 expect(()=>draw(initial(),'ssr50',1,true)).toThrow()
})
