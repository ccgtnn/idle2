import {expect,it} from 'vitest'
import {Fight,setup,simulate} from '../src/modules/battle'

const commands=Array.from({length:4500},(_,n)=>({tick:1+Math.floor(n/5),slot:n%5}))
it('reads a full unordered manual replay once, including the last slot and tick',()=>{
 const base=setup(2,11)
 const auto=simulate(base,true)
 let reads=0
 const tracked=commands.slice().reverse().map(({tick,slot})=>({get tick(){reads++;return tick},slot}))
 const manual=simulate({...base,manual:true,commands:tracked},true)
 expect(manual).toEqual(auto)
 expect(reads).toBeLessThanOrEqual(4500)
 expect(()=>simulate({...base,manual:true,commands:[...commands,{tick:900,slot:4}]})).toThrow(/повтор/)
})
it('replays appended commands once without reordering the input',()=>{
 const input={...setup(2,11),manual:true}
 const fight=new Fight(input,true)
 while(fight.outcome==='playing'){
  for(const slot of [4,3,2,1,0])input.commands.push({tick:fight.t+1,slot})
  fight.step()
 }
 const copy=structuredClone(input)
 const result=simulate(input,true)
 expect(result.log).toEqual(fight.log)
 expect(result).toEqual(simulate(setup(2,11),true))
 expect(input).toEqual(copy)
})
