import {it,expect} from 'vitest'
import {start} from '../src/modules/garden/magic/state'
import {evolve,gather,storePlant,plant} from '../src/modules/garden/magic/grove'
import {crownOf} from '../src/modules/garden/magic/care/crowns'
import {activate} from '../src/modules/garden/magic/care/effects'
import {infuse} from '../src/modules/garden/magic/care/rules'
import {restore} from '../src/modules/garden/magic/save'
import {assign} from '../src/modules/garden/magic/trial/squad'
import {depart} from '../src/modules/garden/magic/journey/route'

it.each([0,1,4])('unlocks only at 30 from actual harvests, formula %i',id=>{
 const s=start(1)
 evolve(s,4,1)
 const p=s.beds[4]!
 expect(crownOf(p)).toBe(0)
 s.caught[id]=true
 s.wings[id]=5
 s.brews[id]=5
 s.bottles[id*5]=5
 s.materials.fill(6)
 for(let i=0;i<5;i++){
  expect(infuse(s,4,id*5,id)).toBe(true)
  p.stored=3
  expect(crownOf(p)).toBe(0)
  expect(gather(s,4)).toBe(true)
 }
 const expected=[0,1,4].indexOf(id)+1
 expect(crownOf(p)).toBe(expected)
 storePlant(s,4)
 const loaded=restore(JSON.stringify(s))!
 plant(loaded,9,0,true)
 expect(crownOf(loaded.beds[9]!)).toBe(expected)
})
it('matches the active branch and freezes the old appearance on departure',()=>{
 const s=start(1)
 evolve(s,4,1)
 const p=s.beds[4]!
 p.care={xp:[30,29,30],active:1,used:[3,3,0,0,3,0,0,0,0,0,0],wing:-1,rate:0}
 assign(s,[4,5,6])
 depart(s)
 activate(p,2)
 expect(crownOf(p)).toBe(0)
 activate(p,3)
 expect(crownOf(p)).toBe(3)
 expect(crownOf(s.journey.run!.crew[0])).toBe(1)
})
