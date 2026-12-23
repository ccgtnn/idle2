import {it,expect} from 'vitest'
import {initial,unpack,items} from '../src/modules/inventory'
it('keeps nested rewards closed',()=>{
 const bag=Object.freeze(initial())
 const next=unpack(bag,24,3)
 expect(items.length).toBe(25)
 expect(next[2]).toBe(15)
 expect(next[15]).toBe(bag[15])
 expect(next[24]).toBe(0)
})
it('rejects invalid quantities without consuming',()=>{
 const bag=initial()
 for(const n of [0,-1,4,.5,NaN])expect(()=>unpack(bag,0,n)).toThrow()
 expect(bag).toEqual(initial())
})
it('opens the exact quantity and protects against overflow',()=>{
 const bag=initial()
 expect(unpack(bag,0,3)[25]).toBe(3)
 bag[16]=Number.MAX_SAFE_INTEGER
 expect(()=>unpack(bag,2,2)).toThrow()
 expect(bag[2]).toBe(12)
})
