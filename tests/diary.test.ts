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
 const task={kind:'task' as const,title:'Исправлено',done:false}
 const changed=save(rows,initial,task,3)
 expect(save(changed,initial,task,3)).toEqual(changed)
 expect(summary(changed,date)).toMatchObject({task:0,total:1,stage:2})
 expect(summary(rows,date).stage).toBe(3)
 expect(()=>save(rows,initial,{...task,title:' '})).toThrow()
})
it('updates training duration and previews every stage',()=>{
 for(let i=0;i<=3;i++)expect(summary(sample(i),date).stage).toBe(i)
 const training={kind:'training' as const,title:'Жим',minutes:25}
 expect(summary(save(sample(2),initial,training,2),date).training).toBe(25)
 expect(()=>save([],initial,{...training,minutes:-1})).toThrow()
})
