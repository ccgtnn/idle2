import {it,expect} from 'vitest'
import {save,summary} from '../src/modules/special'
import {initial,instant,sample} from '../src/modules/special/lab'
import {day,minute} from '../src/core/time'

const date=day(initial)
it('wake date stays the same at 03:59 and 04:00',()=>{
 const end=instant(initial,'04:00',false)
 const sleep={kind:'sleep' as const,start:instant(initial,'23:30',true),end}
 const before=save([],initial,{...sleep,end:end-minute})
 expect(summary(before,date).sleep).toBe(269)
 expect(summary(before,day(end-minute),date).night?.id).toBe(1)
 expect(summary(before,day(end-minute)).sleep).toBe(0)
 const rows=save(before,initial,sleep,1)
 expect(summary(rows,date).sleep).toBe(270)
 expect(rows).toHaveLength(1)
 expect(()=>save(rows,initial,sleep)).toThrow()
 expect(()=>save([],initial,{...sleep,end:initial+minute})).toThrow()
})
it('corrects and replays a task without extra progress',()=>{
 const rows=sample(3)
 const task={kind:'task' as const,title:'Исправлено',done:false,importance:3 as const}
 const changed=save(rows,initial,task,3)
 expect(save(changed,initial,task,3)).toEqual(changed)
 expect(summary(changed,date)).toMatchObject({task:0,total:1,stage:2})
 expect(summary(rows,date).stage).toBe(3)
 expect(()=>save(rows,initial,{...task,title:' '})).toThrow()
})
it('updates training duration and previews every stage',()=>{
 for(let i=0;i<=3;i++)expect(summary(sample(i),date).stage).toBe(i)
 const training={kind:'training' as const,strength:false,pushups:10,squats:0,abs:0}
 const rows=save(sample(2),initial,training)
 expect(rows).toHaveLength(2)
 expect(summary(rows,date).training.pushups).toBe(10)
 expect(()=>save(rows,initial,{...training,abs:-1})).toThrow()
 expect(()=>save(rows,initial,{...training,squats:1.5})).toThrow()
 const cleared=save(rows,initial,{...training,pushups:0})
 expect(summary(cleared,date).stage).toBe(1)
 expect(summary(save(cleared,initial,{...training,pushups:0,strength:true}),date).stage).toBe(2)
})
it('weights only completed tasks and replaces the previous weight',()=>{
 const task={kind:'task' as const,title:'Книга',done:true,importance:1 as const}
 const rows=save(sample(3),initial,task)
 expect(summary(rows,date).rewardWeight).toBe(3)
 const edited=save(rows,initial,{...task,importance:3},4)
 expect(summary(edited,date).rewardWeight).toBe(5)
 expect(summary(save(edited,initial,{...task,done:false},4),date).rewardWeight).toBe(2)
 expect(()=>save([],initial,{...task,importance:4 as 1})).toThrow()
})

import {pose,sleepScore} from '../src/modules/special/status'
it.each([
 ['22:30','08:00',10],['23:30','09:00',9],['23:40','07:20',8.7],
 ['00:00','09:30',7],['01:00','09:00',6],['02:00','10:00',3],
 ['03:00','12:00',0],['23:00','05:00',8]
] as const)('shtab2 sleep %s–%s', (bed,wake,score)=>{
 expect(sleepScore(instant(initial,bed,bed>=wake),instant(initial,wake,false))).toBe(score)
})
it('reacts to edits, and ignores ordinary exercises',()=>{
 expect(pose(false,null)).toBe('walking')
 expect(pose(true,null)).toBe('strong')
 expect(pose(false,7)).toBe('walking')
 expect(pose(true,6.9)).toBe('both')
 const strength=sample(2)
 expect(summary(strength,date).character).toBe('strong')
 const bad=save(strength,initial,{kind:'sleep',start:initial-300*minute,end:initial},1)
 expect(summary(bad,date).character).toBe('both')
 const tired=save(bad,initial,{...summary(bad,date).training,strength:false})
 expect(summary(tired,date).character).toBe('tired')
})
it('rejects separate intervals on one wake date, including edits across dates',()=>{
 const night={kind:'sleep' as const,start:instant(initial,'23:00',true),end:instant(initial,'03:59',false)}
 const first=save([],initial,night)
 const other={kind:'sleep' as const,start:instant(initial,'05:00',false),end:initial}
 expect(()=>save(first,initial,other)).toThrow('уже записан')
 const previous=save(first,initial,{...night,start:night.start-480*minute,end:night.start})
 expect(()=>save(previous,initial,other,2)).toThrow('уже записан')
 expect(previous).toHaveLength(2)
 expect(summary(previous,date).sleep).toBe(299)
 const edited=save(first,initial,other,1)
 expect(edited).toHaveLength(1)
 expect(summary(edited,date).night?.id).toBe(1)
 expect(summary(edited,date).sleep).toBe(222)
})

import {monthDays,noon,previousDate,shiftMonth} from '../src/core/calendar'
import {sleepTime} from '../src/modules/special/calendar'
it('calendar handles leap years, Monday start and year boundaries',()=>{
 expect(previousDate('2026-01-01')).toBe('2025-12-31')
 expect(shiftMonth('2026-01-31',-1)).toBe('2025-12-01')
 expect(monthDays('2024-02-01').at(-1)).toBe('2024-02-29')
 expect(monthDays('2026-12-23').slice(0,2)).toEqual(['','2026-12-01'])
 expect(sleepTime(442)).toBe('7:22')
})
it('isolates all entries by selected date including early waking across New Year',()=>{
 const t=noon('2026-01-01')
 const rows=save(sample(3),t,{kind:'sleep',start:instant(t,'20:08',true),end:instant(t,'03:30',false)})
 expect(summary(rows,'2026-01-01')).toMatchObject({sleep:442,stage:1,total:0,rewardWeight:0,training:{strength:false}})
 expect(summary(rows,'2025-12-31').stage).toBe(0)
 expect(summary(rows,date)).toEqual(summary(sample(3),date))
})

import {historyByDay} from '../src/modules/special'
it('groups by recorded date, keeps newer days first and totals independent',()=>{
 const rows=save(sample(3),noon('2026-12-18'),{kind:'task',title:'План',importance:3,done:false})
 const groups=historyByDay(rows)
 expect(groups.map(g=>g.date)).toEqual([date,'2026-12-18'])
 expect(groups[0].entries.map(r=>r.kind)).toEqual(['sleep','training','task'])
 expect(groups[0].stats).toMatchObject({stage:3,rewardWeight:2})
 expect(groups[1].stats).toMatchObject({stage:0,rewardWeight:0,total:1})
})

import {encode,decode} from '../src/modules/special/archive'
it('restores history with stable IDs after removing a workout',()=>{
 const rows=save(sample(3),initial,{kind:'training',strength:false,pushups:0,squats:0,abs:0})
 expect(decode(encode(rows),date)).toEqual(rows)
})
it('rejects invalid backups as a whole',()=>{
 const rows=sample(3)
 const task=rows.find(r=>r.kind==='task')!
 for(const patch of [{done:1},{importance:0},{date:'2025-02-30'},{title:' '},{id:0},{kind:'unknown'}])
  expect(()=>decode(encode([{...task,...patch}] as typeof rows),date)).toThrow()
 expect(()=>decode(encode(rows).replace('"version":1','"version":2'),date)).toThrow()
 for(const row of rows)expect(()=>decode(encode([...rows,{...row,id:row.kind==='task'?row.id:999}]),date)).toThrow()
})
it('rejects overlapping nights on distinct wake dates',()=>{
 const end=instant(initial,'00:30',false)
 const first={kind:'sleep' as const,id:1,date:day(initial-1440*minute),start:end-120*minute,end:end-45*minute}
 expect(()=>decode(encode([first,{...first,id:2,date,start:end-60*minute,end}]),date)).toThrow()
})
