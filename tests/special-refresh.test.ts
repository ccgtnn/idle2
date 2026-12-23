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
