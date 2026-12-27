import {expect,it} from 'vitest'
import {initial,ship,step,collect,craft,upgrade,adopt,arm,storeCage} from '../src/modules/farm'
import {changes,snapshot,activity} from '../src/modules/farm/motion'

it('only animates a successful pickup once, including a cat pickup',()=>{
 const s=initial()
 s.stock.egg=12
 const before=snapshot(s)
 collect(s,1);expect(changes(before,s)).toEqual([])
 s.stock.egg=0
 collect(s,1);expect(changes(before,s)).toMatchObject([{kind:'goods',icon:9}])
 const after=snapshot(s);collect(s,1);expect(changes(after,s)).toEqual([])
 const cat=initial();adopt(cat,'cat');cat.drops[0].x=27;cat.drops[0].y=72
 const old=snapshot(cat);step(cat);expect(changes(old,cat)).toHaveLength(1)
})
it('excludes expired items and escaped beasts',()=>{
 const s=initial();s.tick=219
 const before=snapshot(s);step(s);expect(changes(before,s)).toEqual([])
 s.tick=299;arm(s);step(s)
 const c=snapshot(s);s.tick=479;step(s)
 expect(changes(c,s)).toEqual([])
 s.tick=639;arm(s);step(s)
 const b=snapshot(s);storeCage(s);expect(changes(b,s)).toMatchObject([{icon:44}])
})
it('keeps the actual cycle length during upgrades and signals simultaneous completion',()=>{
 const s=initial();s.money=500;s.stock={egg:2,wheat:2,milk:2}
 craft(s,'flour');upgrade(s,'mill')
 expect(activity(s,'mill')).toBe(1)
 for(let i=0;i<30;i++)step(s)
 expect(activity(s,'mill')).toBe(.5)
 craft(s,'cheese');ship(s,{egg:1})
 for(let i=0;i<89;i++)step(s)
 const before=snapshot(s);step(s)
 expect(changes(before,s)).toMatchObject([{kind:'goods',icon:20},{kind:'coins'}])
 expect(activity(s,'cart')).toBe(0)
})
