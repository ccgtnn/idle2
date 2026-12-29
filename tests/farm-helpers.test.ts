import {it,expect} from 'vitest'
import {initial,adopt,step,collect,ship,arm,catchTap,used} from '../src/modules/farm'
function setup(){
 const s=initial()
 s.grass=[];s.money=100
 return s
}
function run(s:ReturnType<typeof initial>,ticks:number){
 for(let i=0;i<ticks;i++)step(s)
}
it('charges once per pet and keeps the herd independent',()=>{
 const s=setup()
 expect(adopt(s,'cat')).toBe('')
 expect(adopt(s,'cat')).toBeTruthy()
 expect(adopt(s,'dog')).toBe('')
 expect(s.money).toBe(15)
 expect(s.animals).toHaveLength(2)
 const poor=setup();poor.money=34
 expect(adopt(poor,'cat')).toBeTruthy()
 expect(poor.pets).toEqual({})
})
it('cat collects oldest first and never duplicates a manual pickup',()=>{
 const s=setup();adopt(s,'cat')
 s.drops.push({id:2,item:'milk',x:27,y:72,expires:230},{id:3,item:'wheat',x:40,y:68,expires:240})
 run(s,40);expect(s.stock).toEqual({egg:1})
 collect(s,1);collect(s,2);run(s,120)
 expect(s.stock).toEqual({egg:1,milk:1,wheat:1})
})
it('waits at a full store then collects after dispatch',()=>{
 const s=setup();s.stock={egg:10,fox:1};adopt(s,'cat')
 run(s,50);expect(s.drops).toHaveLength(1)
 ship(s,{egg:1});run(s,50)
 expect(used(s)).toBe(12);expect(s.drops).toHaveLength(0)
})
it('skips expired items',()=>{
 const s=setup();s.drops[0].expires=2;adopt(s,'cat')
 run(s,70);expect(used(s)).toBe(0)
})
it('guard prevents theft but leaves manual capture available',()=>{
 const s=setup();adopt(s,'dog');s.stock.egg=1;s.tick=299
 run(s,25);expect(s.enemy?.blockedX).toBeDefined()
 run(s,66);expect(s.stock.egg).toBe(1);expect(s.cage).toBeNull()
 s.tick=639;run(s,25);expect(s.enemy?.blockedX).toBeDefined()
 for(let i=0;i<4;i++)catchTap(s)
 expect(s.cage?.kind).toBe('bear')
})
it('trap has priority and cat does not collect cages',()=>{
 const s=setup();adopt(s,'dog');adopt(s,'cat');arm(s);s.tick=299
 run(s,30);expect(s.cage?.kind).toBe('fox')
 expect(s.enemy).toBeNull();expect(s.stock.fox).toBeUndefined()
})
