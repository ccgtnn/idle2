import {save} from '../src/modules/special/index'
import {expect,it} from 'vitest'
import {journal} from '../src/modules/special/journal'
import {initial,sample} from '../src/modules/special/lab'
import {encode,importDiary} from '../src/modules/special/archive'
import {calendarDate,minute} from '../src/core/time'

const today=calendarDate(initial)
const rows=sample(3)
it('keeps unreadable data until confirmed recovery and resumes autosaving',()=>{
 let bytes='broken'
 const file={read:()=>bytes,write:(text:string)=>{bytes=text;return true}}
 const session=journal(today,file)
 expect(session.original).toBe('broken')
 expect(session.persist(rows)).toContain('Только сеанс')
 expect(bytes).toBe('broken')
 expect(session.persist(rows,true)).toBe('')
 expect(journal(today,file).rows).toEqual(rows)
 expect(session.persist([])).toBe('')
 expect(journal(today,file).rows).toEqual([])
})
it('does not resume ordinary writes after a failed restore',()=>{
 for(const write of [()=>false,()=>{throw Error('quota')}]){
  const session=journal(today,{read:()=>'broken',write})
  expect(session.persist(rows,true)).not.toBe('')
  expect(session.persist(rows)).toContain('Только сеанс')
 }
})
it('blocked storage cannot be overwritten',()=>{
 const session=journal(today,{read:()=>{throw Error()},write:()=>true})
 expect(session.blocked).toBe(true)
 expect(session.persist(rows,true)).toContain('недоступно')
})
it('imports sleep at wake time but not one minute before',()=>{
 expect(()=>importDiary(encode(rows),initial-minute)).toThrow('Подъём')
 expect(importDiary(encode(rows),initial)).toEqual(rows)
 expect(importDiary(encode(rows),initial+1440*minute)).toEqual(rows)
})
it('keeps a future diary exportable even after a requested v1 restore',()=>{
 const original=JSON.stringify({format:'idle2-diary',version:2,rows})
 let writes=0
 const session=journal(today,{read:()=>original,write:()=>{writes++;return true}})
 expect(session.future).toBe(true)
 expect(session.persist(rows,true)).toContain('Новая версия')
 expect(session.original).toBe(original)
 expect(writes).toBe(0)
})
it('accepts the last v1 id, permits edits, and refuses overflow before persisting',()=>{
 const max=Number.MAX_SAFE_INTEGER-1
 const task={kind:'task',title:'Последняя',done:false,importance:1} as const
 const load=(id:number)=>importDiary(encode([{...task,date:today,id}]),initial)
 const full=load(max)
 expect(save(load(max-1),initial,task).at(-1)?.id).toBe(max)
 expect(()=>load(max+1)).toThrow()
 const changed=save(full,initial,{...task,done:true},max)
 expect(importDiary(encode(changed),initial)).toEqual(changed)
 let writes=0
 const session=journal(today,{read:()=>encode(full),write:()=>{writes++;return true}})
 expect(()=>session.persist(save(session.rows,initial,task))).toThrow('Закончились номера')
 expect(writes).toBe(0)
 expect(session.rows).toEqual(full)
})
