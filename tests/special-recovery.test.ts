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
