import {expect,it} from 'vitest'
import {initial,ship,step,collect,craft,upgrade,adopt,arm,storeCage} from '../src/modules/farm'
import {project,activity} from '../src/modules/farm/motion'
import type {FarmEvent} from '../src/modules/farm/events'

it('only animates a successful pickup once, including a cat pickup',()=>{
 const s=initial(),events:FarmEvent[]=[]
 s.stock.egg=12
 collect(s,1,events);expect(events).toEqual([])
 s.stock.egg=0
 collect(s,1,events);collect(s,1,events)
 expect(events.map(project)).toMatchObject([{kind:'goods',icon:9}])
 const cat=initial();adopt(cat,'cat');cat.drops[0].x=27;cat.drops[0].y=72
 step(cat,events);expect(events).toHaveLength(2)
})
it('shows a pickup even if the cat collects a new product in the tick it appears',()=>{
 const s=initial(),events:FarmEvent[]=[]
 s.drops=[];adopt(s,'cat')
 s.wheat.push({id:3,x:27,y:72,ready:1,grow:80})
 step(s,events)
 expect(s.drops).toHaveLength(0)
 expect(events.map(project)).toEqual([{kind:'goods',x:27,y:72,icon:22}])
})
it('excludes expired items and escaped beasts',()=>{
 const s=initial(),events:FarmEvent[]=[]
 s.tick=219;step(s,events)
 s.tick=299;arm(s);step(s,events);s.tick=479;step(s,events)
 expect(events).toEqual([])
 s.tick=639;arm(s);step(s,events);storeCage(s,events)
 expect(events.map(project)).toMatchObject([{icon:44}])
})
it('keeps the cycle length during upgrades and signals simultaneous completion',()=>{
 const s=initial(),events:FarmEvent[]=[]
 s.money=500;s.stock={egg:2,wheat:2,milk:2}
 craft(s,'flour');upgrade(s,'mill')
 expect(activity(s,'mill')).toBe(1)
 for(let i=0;i<30;i++)step(s)
 expect(activity(s,'mill')).toBe(.5)
 craft(s,'cheese');ship(s,{egg:1})
 for(let i=0;i<89;i++)step(s)
 step(s,events)
 expect(events.map(project)).toMatchObject([{kind:'goods',icon:20},{kind:'coins'}])
 expect(activity(s,'cart')).toBe(0)
})
