import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {apply,dawn} from '../src/app/model'
import {open,write} from '../src/app/store'
import {day,minute} from '../src/core/time'
const w=dawn()
const next=(n:number)=>({kind:'advance' as const,to:w.time+n*minute})
it('day and reproducible offline income',()=>{
 expect(day(w.time)).toBe('2026-12-22')
 expect(day(next(1).to)).toBe('2026-12-23')
 const end=apply(w,next(10080))
 expect(apply(apply(w,next(.5)),next(10080))).toEqual(end)
 expect(apply(end,next(1))).toEqual(end)
})
it('separate saves, replay, abort, two writers',async()=>{
 const a=await open('lab'),b=await open('lab'),g=await open('game')
 const init=await write(a,w,'start',0,s=>s.world=apply(w,next(10)))
 const flash=s=>s.world=apply(s.world,{kind:'light'})
 const results=await Promise.allSettled([write(a,w,'one',1,flash),write(b,w,'two',1,flash)])
 expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1)
 const id=results[0].status==='fulfilled'?'one':'two'
 await expect(write(a,w,'err',2,s=>{flash(s);throw Error('abort')})).rejects.toThrow('abort')
 const replay=await write(b,w,id,1,flash)
 expect(replay.world).toEqual({...init.world,flashes:1,work:7*minute})
 expect((await write(g,w,'start',0,()=>{})).world).toEqual(w)
 a.close();b.close();g.close()
})
it('Перед рассветом → 04:00, then one hour and a flash',()=>{
 const s=apply(apply(apply(w,next(1)),next(61)),{kind:'light'})
 expect([day(s.time),s.work/minute,s.flashes]).toEqual(['2026-12-23',58,1])
})
import {serial} from '../src/app/queue'
it('continues in order after the fifth command fails',async()=>{
 const enqueue=serial(), log:number[]=[]
 const results=await Promise.allSettled(Array.from({length:10},(_,i)=>enqueue(async()=>{
   if(i===4)throw Error('failed')
   log.push(i+1)
 })))
 expect(results[4].status).toBe('rejected')
 expect(log).toEqual([1,2,3,4,6,7,8,9,10])
})
