import {expect,it} from 'vitest'
import {writeQueue} from '../src/apps/progress/queue'

it('keeps profile writes in order, including after a failed operation',async()=>{
 const queue=writeQueue(),events:string[]=[]
 const gate=Promise.withResolvers<void>()
 const first=queue.enqueue(async()=>{
  events.push('start')
  await gate.promise
  events.push('failed')
  throw Error('cancel')
 })
 const second=queue.enqueue(async()=>{events.push('second');return 42})
 const read=queue.idle().then(()=>events.push('read'))
 await writeQueue().enqueue(async()=>events.push('other profile'))
 expect(events).toEqual(['start','other profile'])
 gate.resolve()
 await expect(first).rejects.toThrow('cancel')
 expect(await second).toBe(42)
 await read
 expect(events.slice(2)).toEqual(['failed','second','read'])
})
