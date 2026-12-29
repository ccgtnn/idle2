import {it,expect} from 'vitest'
import {board,hint,play} from '../src/modules/dungeon'
it('stable boards and deterministic cascades',()=>{
 for(const n of [5,6,7,8])for(let seed=1;seed<25;seed++){
  let s=board(n,seed)
  for(let turn=0;turn<10;turn++){
   const [a,b]=hint(s)!
   const next=play(s,a,b)!
   if(!turn)expect(next).toEqual(play(board(n,seed),a,b))
   s=next.state
   expect(new Set(s.cells.map(g=>g.id)).size).toBe(n*n)
   const c=s.cells.map(g=>g.kind)
   expect(c.some((k,i)=>i%n>=2&&k===c[i-1]&&k===c[i-2]||k===c[i-n]&&k===c[i-2*n])).toBe(false)
  }
 }
})
it('rejects wraparound, non-adjacent and empty moves without mutation',()=>{
 const s=board()
 for(const b of [-1,0,2,8,NaN])expect(play(s,0,b)).toBeUndefined()
 expect(play(s,6,7)).toBeUndefined()
 expect(play(s,1,2)).toBeUndefined()
 expect(s).toEqual(board())
})
it('chains powers exactly once',()=>{
 const s=board(7,11,true)
 const w=play(s,24,25)!.waves[0]
 expect(w.fired.length).toBe(5)
 expect(new Set(w.removed).size).toBe(w.removed.length)
})
it.each([[2,16,23,'row'],[8,30,31,'blast'],[13,28,29,'nova'],[15,24,25,'column'],[20,40,47,'cross']] as const)(
 'creates the expected special for seed %i',(seed,a,b,power)=>{
  expect(play(board(7,seed),a,b)!.waves[0].after.some(g=>g.power===power)).toBe(true)
 })
it('finds both legal swaps beside the last rock on the fourth floor',()=>{
 const s=board(6,43,false,[0,1,2,3,5],[21])
 const rows=['553122','201125','352530','021212','235321','031100']
 s.cells.forEach((g,k)=>g.kind=Number(rows[Math.floor(k/6)][k%6]))
 const moves=[]
 for(let a=0;a<36;a++)for(const b of [a+1,a+6]){
  const move=play(s,a,b)
  if(!move)continue
  expect(move.waves[0].rocks).toEqual([])
  moves.push([a,b])
 }
 expect(moves).toEqual([[14,20],[22,28]])
 expect(hint(s)).toEqual([14,20])
})
