import {it,expect} from 'vitest'
import {save,summary} from '../src/modules/diary'
import {initial,instant,sample} from '../src/modules/diary/lab'
import {day,minute} from '../src/core/time'

const date=day(initial)
it('counts sleep once on waking, including exactly 04:00',()=>{
 const end=instant(initial,'04:00',false)
 const sleep={kind:'sleep' as const,start:instant(initial,'23:30',true),end}
 const before=save([],initial,{...sleep,end:end-minute})
 expect(summary(before,date).sleep).toBe(0)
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

import {pose,sleepScore} from '../src/modules/diary/status'
it.each([
 ['22:30','08:00',10],['23:30','09:00',9],['23:40','07:20',8.7],
 ['00:00','09:30',7],['01:00','09:00',6],['02:00','10:00',3],
 ['03:00','12:00',0],['23:00','05:00',8]
] as const)('shtab2 sleep %s–%s', (bed,wake,score)=>{
 expect(sleepScore(instant(initial,bed,bed>=wake),instant(initial,wake,false))).toBe(score)
})
it('uses the longest sleep, reacts to edits, and ignores ordinary exercises',()=>{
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
 const nap=save(tired,initial,{kind:'sleep',start:initial-400*minute,end:initial-310*minute})
 expect(summary(nap,date).score).toBe(summary(tired,date).score)
})
