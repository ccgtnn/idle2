import {expect,it} from 'vitest'
import {start,type Grove} from '../src/modules/garden/magic/state'
import {limit} from '../src/modules/garden/magic/catalog'
import {storePlant,swap,tick} from '../src/modules/garden/magic/grove'
import {prepareGift,giftPlan} from '../src/modules/garden/magic/gifts'
import {batch,batchSize,series,brew,cancel,earlier,forecast,fromSource,pending,occupied} from '../src/modules/garden/magic/lab'
import {restore} from '../src/modules/garden/magic/save'
const t=1800000000000
function fixture(){
 const s=start(t)
 s.wings.fill(10,0,17)
 s.caught.fill(true,0,17)
 s.materials.fill(12)
 return s
}
const copy=(s:Grove)=>restore(JSON.stringify(s))!
function lotus(){
 const s=fixture()
 Object.assign(s.beds[4]!,{id:1,path:1,bloom:6,stored:4})
 s.brews[6]=1
 s.known[1]=true
 return s
}
it('reserves only an affordable series and never accepts a sixth order',()=>{
 const s=fixture()
 expect(batchSize(s,0)).toBe(5)
 expect(batch(s,0,5)).toBe(true)
 expect(occupied(s)).toBe(5)
 expect(s.wings[0]).toBe(5)
 expect(s.materials[3]).toBe(7)
 expect(s.materials[5]).toBe(7)
 const saved=copy(s)
 expect(brew(s,0)).toBe(false)
 expect(series(s,[1])).toBe(false)
 expect(s).toEqual(saved)
 tick(s,t+60000)
 expect(s.bottles[0]).toBe(5)
 expect(s.brews[0]).toBe(5)
 expect(occupied(s)).toBe(0)
})
it('checks shared materials and missing butterflies before reserving any resources',()=>{
 const s=fixture()
 s.materials[5]=1
 const old=copy(s)
 expect(series(s,[0,1])).toBe(false)
 expect(batch(s,0,2)).toBe(false)
 expect(series(s,[11])).toBe(false)
 expect(batch(s,0,1.5)).toBe(false)
 expect(s).toEqual(old)
})
it('applies a rank change only on the following brew and preserves exact elapsed time offline',()=>{
 const s=fixture()
 s.brews[0]=15;s.brews[1]=2
 series(s,[2,0,1])
 expect(forecast(s).rows.map(x=>x.grade)).toEqual([1,1])
 const offline=copy(s)
 tick(s,t+24000);tick(s,t+36000);tick(s,t+60000)
 tick(offline,t+60000)
 expect(offline).toEqual(s)
 expect(s.bottles[10]).toBe(1)
 expect(s.bottles[1]).toBe(1)
 expect(s.bottles[6]).toBe(1)
 tick(offline,t+90000)
 expect(offline.bottles).toEqual(s.bottles)
})
it('returns the original rare butterfly once and does not cancel another item after a timer fires',()=>{
 const s=fixture()
 brew(s,0)
 const before=copy(s)
 brew(s,6,11)
 expect(pending(s,6)).toBe(2)
 const rare=s.queue[0]
 expect(cancel(s,rare)).toBe(true)
 expect(cancel(s,rare)).toBe(false)
 expect(s).toEqual(before)
 brew(s,6,11);brew(s,1)
 const first=s.queue[0]
 tick(s,t+12000)
 expect(cancel(s,first)).toBe(false)
 expect(s.queue[0].id).toBe(1)
 tick(s,t+36000)
 expect(s.bottles[30]).toBe(2)
 expect(s.twins[6]).toBe(1)
 expect(s.brews[6]).toBe(1)
})
it('reorders without restarting and refunds only when stocks have room',()=>{
 const s=fixture()
 series(s,[0,1,2])
 const job=s.job
 expect(earlier(s,s.queue[1])).toBe(true)
 expect(s.job).toEqual(job)
 expect(s.queue.map(o=>o.id)).toEqual([2,1])
 s.materials[0]=limit
 const saved=copy(s)
 expect(cancel(s,s.queue[0])).toBe(false)
 expect(s).toEqual(saved)
})
it('refunds harvest to the original source in the nursery and releases holds when brewing starts',()=>{
 const s=lotus()
 s.beds[4]!.gift=2
 brew(s,1)
 expect(fromSource(s,4)).toBe(true)
 expect(fromSource(s,4)).toBe(false)
 swap(s,4,5)
 storePlant(s,5)
 const other=copy(s)
 expect(cancel(s,s.queue[0])).toBe(true)
 expect(s.stock[0].stored).toBe(4)
 expect(s.stock[0].hold).toBeUndefined()
 tick(other,t+48000)
 expect(other.bottles[30]).toBe(1)
 expect(other.stock[0].stored).toBe(0)
 expect(other.stock[0].hold).toBeUndefined()
 expect(copy(other)).toEqual(other)
})
it('prepares only missing gift ingredients, excludes rare butterflies, never chooses the gift',()=>{
 const s=lotus()
 expect(giftPlan(s,4,1)?.ids).toEqual([1,6])
 s.wings[6]=0
 expect(prepareGift(s,4,1)).toBe(false)
 expect(s.wings[11]).toBe(10)
 s.wings[6]=1
 brew(s,1)
 expect(giftPlan(s,4,1)?.ids).toEqual([6])
 expect(prepareGift(s,4,1)).toBe(true)
 expect(prepareGift(s,4,1)).toBe(false)
 tick(s,t+48000)
 expect(prepareGift(s,4,1)).toBe(false)
 expect(s.beds[4]?.gift).toBe(0)
})
it('rejects impossible or malformed queue saves',()=>{
 const s=fixture()
 series(s,[0,1])
 for(const queue of [[{id:1,wing:-2}],[{id:1,wing:11}],Array(5).fill({id:0,wing:0}),[null],{}]){
  expect(restore(JSON.stringify({...s,queue}))).toBeNull()
 }
 expect(restore(JSON.stringify({...s,job:null}))).toBeNull()
 expect(restore(JSON.stringify({...s,version:5}))).toBeNull()
})
