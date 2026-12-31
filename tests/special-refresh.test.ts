import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {progress} from '../src/apps/progress/session'
import {save} from '../src/modules/special'
import {encode} from '../src/modules/special/ui'

it('refreshes a stale tab without writes, replays or lowering the last allocated ID',async()=>{
 const now=()=>1797997320000
 let source=encode([])
 const open=()=>progress({name:'refresh',read:()=>source,now,seed:()=>41})
 const a=open(),b=open()
 try{
  const first=await a.load(),second=await b.load()
  const task={kind:'task',done:true,title:'Прогулка',importance:1} as const
  const rows=save([],now(),task)
  expect(await first.persist(rows)).toBe('')
  expect(await first.persist([],true)).toBe('')
  expect(await second.persist(rows)).toMatch(/вкладка/)
  const before=await a.archive()
  source=encode(rows)
  await expect(second.reload!()).rejects.toThrow(/Старая версия/)
  expect(b.current.value?.revision).toBe(0)
  source=encode([])
  const fresh=await second.reload!()
  expect(fresh).toEqual({rows:[],lastId:1})
  expect(b.current.value).toEqual(a.current.value)
  expect(b.reward.value).toEqual([])
  expect(b.warning.value).toBe('')
  expect(await b.archive()).toBe(before)
  expect(await second.persist(save(fresh.rows,now(),task,undefined,fresh.lastId))).toBe('')
  expect(b.current.value?.wallet.crystals).toBe(50)
  expect(b.current.value?.recent).toHaveLength(1)
  expect(b.current.value?.rows[0].id).toBe(2)
 }finally{a.close();b.close()}
})

it('keeps newer diary entries when another tab replays the starter gift before saving',async()=>{
 const now=()=>1797997320000
 const open=()=>progress({name:'diary-starter-replay',read:()=>null,now,seed:()=>41})
 const a=open(),b=open()
 try{
  const first=await a.load(),second=await b.load()
  const workout={kind:'training',strength:false,pushups:25,squats:0,abs:0} as const
  const gift=await a.starter()
  const rows=save([],now(),workout)
  expect(await first.persist(rows)).toBe('')
  const before=await a.archive()
  const replay=b.starter()
  const stale=second.persist(save([],now(),{...workout,pushups:1}))
  expect(await replay).toEqual(gift)
  expect(b.current.value).toEqual(a.current.value)
  expect(await stale).toMatch(/вкладка/)
  expect(await second.persist([],true)).toMatch(/вкладка/)
  expect(await b.archive()).toBe(before)
  const fresh=await second.reload!()
  expect(fresh.rows).toEqual(rows)
  expect(await second.persist(save(fresh.rows,now(),{...workout,pushups:26}))).toBe('')
  expect(b.current.value!.wallet).toMatchObject({crystals:26,ticket_normal:20})
  expect(b.current.value!.recent[0]).toMatchObject({from:25,units:26,rolls:[]})
 }finally{a.close();b.close()}
})

it('allows edits after a replay with unchanged rows but detects a removed row by its ID',async()=>{
 const now=()=>1797997320000
 const open=()=>progress({name:'diary-removed-replay',read:()=>null,now,seed:()=>41})
 const a=open(),b=open(),c=open()
 try{
  const first=await a.load(),second=await b.load(),third=await c.load()
  const task={kind:'task',done:true,title:'Прогулка',importance:1} as const
  await a.starter()
  await b.starter()
  expect(await second.persist(save([],now(),task))).toBe('')
  expect(await second.persist([],true)).toBe('')
  await c.starter()
  expect(await third.persist([])).toMatch(/вкладка/)
  expect(await third.reload!()).toEqual({rows:[],lastId:1})
  expect(await third.persist([])).toBe('')
  expect(await first.persist([])).toMatch(/вкладка/)
 }finally{a.close();b.close();c.close()}
})
