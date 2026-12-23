import {it,expect} from 'vitest'
import {save,type Diary} from '../src/modules/special'
import {initialGame,settle} from '../src/apps/progress/settle'
import {quote,balance} from '../src/modules/economy/earned'
import {credit} from '../src/modules/inventory/wallet'
const at=Date.parse('2026-12-23T12:00:00+05:00')
const night=save([],at,{kind:'sleep',start:at-13*3600000,end:at-3*3600000})
const training=(rows:Diary,pushups:number,time=at,squats=0)=>save(rows,time,{kind:'training',strength:false,pushups,squats,abs:0})
const task={kind:'task',title:'A',importance:2,done:true} as const
let n=0
const update=(rows:Diary,chapter=1,restore=false)=>({rows,chapter,restore,at,id:String(++n)})
it('pays the approved day with two independent identical tasks and one roll per event',()=>{
 const s=initialGame([],41)
 let rows=save(night,at,{kind:'training',strength:true,pushups:50,squats:0,abs:0})
 for(const importance of [1,1,1,2,2,3] as const)rows=save(rows,at,{...task,importance})
 const receipts=settle(s,update(rows))
 expect(receipts.reduce((a,b)=>a+b.duration,0)).toBe(28.5*60)
 expect(receipts.flatMap(r=>r.rolls)).toHaveLength(10)
 expect(s.wallet).toMatchObject({crystals:1200,gold:3420,xp:2280,essence:342,wood:285})
 const before=structuredClone(s)
 expect(settle(s,update(rows))).toEqual([])
 expect(s).toEqual(before)
})
it('carries each exercise independently across days, not imported or paid repetitions',()=>{
 const s=initialGame(training([],100),1)
 let rows=training(s.rows,124,at,23)
 expect(settle(s,update(rows))[0].rolls).toEqual([])
 rows=training(rows,0,at,0);settle(s,update(rows))
 rows=training(rows,124,at,23);expect(settle(s,update(rows))).toEqual([])
 rows=training(rows,1,at+86400000,1)
 const results=settle(s,update(rows))
 expect(results.map(r=>r.rolls.length)).toEqual([1,0])
 expect(s.rates.reps).toMatchObject({pushups:0,squats:24})
 expect(s.wallet.crystals).toBe(49)
})
it('is invariant to split inputs and uses the maximum chapter only on new volume',()=>{
 const a=initialGame([],7),b=initialGame([],7)
 for(let i=1;i<=50;i++)settle(a,update(training([],i),3))
 settle(b,update(training([],50),3))
 expect(a.wallet).toEqual(b.wallet)
 expect(a.rates).toEqual(b.rates)
 const first=structuredClone(b.recent[0])
 settle(b,update(training([],10),4,true))
 expect(settle(b,update(training([],50),1))).toEqual([])
 const [part]=settle(b,update(training([],52),1))
 expect([part.chapter,part.from,part.amounts.crystals]).toEqual([4,50,2])
 expect(b.recent[1]).toEqual(first)
})
it('keeps the exercise key at 04:00 and never rerolls a cancelled task or increased stars',()=>{
 const s=initialGame([],2000)
 const rows=save([],at,task)
 const t=Date.parse('2026-12-23T04:00:00+05:00')
 const [first]=settle(s,{...update(rows),at:t-1})
 expect(first.day).toBe('2026-12-22')
 expect(first.rolls).toHaveLength(1)
 const seed=s.rates.seed
 settle(s,update(save(rows,at,{...task,done:false},1)))
 expect(settle(s,{...update(rows),at:t})).toEqual([])
 const [extra]=settle(s,update(save(rows,at,{...task,importance:3},1)))
 expect(extra.amounts.crystals).toBe(50)
 expect(s.rates.seed).toBe(seed)
})
it('covers the loot table including a miss, validates every inventory ID',()=>{
 const state={seed:12,carry:{},reps:{}}
 const results=new Set()
 for(let i=0;i<12000;i++){
  const q=quote(state,{kind:'sleep',units:1,from:0},1)
  credit({},q.amounts)
  results.add(q.rolls[0])
 }
 expect(results).toEqual(new Set([...Object.keys(balance.loot),null]))
})
it('credits 10 → 0 → 10 → 12 with and without a task, without another lottery',()=>{
 for(const intermediate of [true,false]){
  const s=initialGame([],7)
  let rows=training([],10)
  settle(s,update(rows))
  if(intermediate){rows=save(rows,at,task);settle(s,update(rows))}
  const seed=s.rates.seed
  for(const n of [0,10,12]){rows=training(rows,n);settle(s,update(rows))}
  expect(s.wallet.crystals).toBe(intermediate?112:12)
  expect(s.rates.seed).toBe(seed)
  expect(s.rates.reps.pushups).toBe(12)
 }
})
it('rejects an ambiguous imported task identity without paying the replacement',()=>{
 const s=initialGame(save([],at,task),7)
 expect(()=>settle(s,update(save([],at,{...task,title:'другое'}),1,true))).toThrow(/Сверьте/)
 expect(s.wallet).toEqual({})
})
it('does not pay or roll again for the same excellent night after empty v1 restore',()=>{
 const s=initialGame([],42)
 settle(s,update(night))
 const seed=s.rates.seed
 settle(s,update([],1,true))
 settle(s,update(night.map(r=>({...r,id:2}))))
 expect(s.wallet.crystals).toBe(250)
 expect(s.rates.seed).toBe(seed)
 expect(s.recent).toHaveLength(2)
})
it('keeps sleep keys on date edits, v1 imports and upgrades from row-only saves',()=>{
 const s=initialGame([],1)
 settle(s,update(night))
 delete s.limits.ids
 settle(s,update([],1,true))
 const changed=night.map(r=>({...r,id:2}))
 expect(settle(s,update(changed))).toEqual([])
 const moved=changed.map(r=>({...r,date:'2026-12-24'}))
 expect(settle(s,update(moved))).toEqual([])
 settle(s,update([],1,true))
 expect(settle(s,update(night.map(r=>({...r,id:3}))))).toEqual([])
 expect(s.wallet.crystals).toBe(250)
})
it('retains independent paid maxima for equal tasks and all four training facts after v1 replacement',()=>{
 const s=initialGame([],77)
 const rows=save(save(save([],at,task),at,task),at,{kind:'training',strength:true,pushups:25,squats:27,abs:28})
 settle(s,update(rows))
 const before=structuredClone(s.rates)
 settle(s,update([],1,true))
 const again=rows.map(r=>({...r,id:r.id+3}))
 expect(settle(s,update(again))).toEqual([])
 expect(s.rates).toEqual(before)
 expect(s.wallet.crystals).toBe(680)
 const [extra]=settle(s,update(save(again,at,task)))
 expect(extra.amounts.crystals).toBe(100)
})
