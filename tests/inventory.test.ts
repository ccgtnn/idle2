import {it,expect} from 'vitest'
import {initial,unpack,items,ids,loot} from '../src/modules/inventory'
it('keeps nested rewards closed after reordering',()=>{
 const reversed=initial([...ids].reverse())
 const next=unpack(Object.freeze(reversed),'gift',3)
 expect(ids.length).toBe(25)
 expect(next).toEqual({...initial(),gift:0,chest_resources:15})
 expect(unpack(reversed,'chest_road',1).gold).toBe(1240100)
 expect(ids.filter(id=>items[id].confirmBatch).sort()).toEqual(['chest_sr','chest_ssr'])
})
it('rejects invalid quantities without consuming',()=>{
 const bag=initial()
 for(const n of [0,-1,4,.5,NaN])expect(()=>unpack(bag,'chest_ssr',n)).toThrow()
 expect(bag).toEqual(initial())
})
it('protects against overflow',()=>{
 const bag=initial()
 bag.iron=Number.MAX_SAFE_INTEGER
 expect(()=>unpack(bag,'chest_resources',2)).toThrow()
 expect(bag.chest_resources).toBe(12)
})
it('matches repeated single openings for every starting quantity',()=>{
 const bag=initial()
 let checked=0
 for(const id of ids.filter(k=>loot[k])){
  let single=bag
  for(let n=1;n<=bag[id];n++){
   single=unpack(single,id,1)
   expect(unpack(bag,id,n)).toEqual(single)
   checked++
  }
 }
 expect(checked).toBe(55)
})
