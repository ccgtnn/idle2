import {it,expect} from 'vitest'
import {historyByDay} from '../src/modules/special'
import {historyPage} from '../src/modules/special/history-page'

const rows=Array.from({length:61},(_,i)=>({
 id:i+1,date:i<6?'2026-01-01':'2026-01-02',kind:'task' as const,
 title:String(i),importance:1 as const,done:i===6
}))
it('paginates even one busy date without losing totals or duplicating records',()=>{
 const days=historyByDay(rows)
 const pages=[1,2,3].map(n=>historyPage(days,n))
 expect(pages.map(p=>p.visible.flatMap(d=>d.entries).length)).toEqual([30,30,1])
 expect(pages.flatMap(p=>p.visible.flatMap(d=>d.entries))).toEqual([...rows].reverse())
 for(const p of pages.slice(0,2))expect(p.visible[0].stats).toMatchObject({stage:1,total:55})
 expect(days[0].entries).toHaveLength(55)
})
it('clamps stale positions after replacing a diary, including empty and exact pages',()=>{
 expect(historyPage([],3)).toEqual({page:1,pages:1,visible:[]})
 expect(historyPage(historyByDay(rows.slice(0,60)),3)).toMatchObject({page:2,pages:2})
})
