import {describe,it,expect} from 'vitest'
import {initial,plant} from '../src/modules/farm'
import {cartPosition} from '../src/modules/farm/motion'
import {keepOnPath} from '../src/modules/farm/paths'

describe('farm graphics tied to simulation',()=>{
 it('moves the cart to the offscreen road and back without an independent animation clock',()=>{
  expect(cartPosition(90)).toBe(0)
  expect(cartPosition(89)).toBeGreaterThan(0)
  expect(cartPosition(79)).toBe(132)
  expect(cartPosition(45)).toBe(132)
  expect(cartPosition(11)).toBe(132)
  expect(cartPosition(5)).toBeLessThan(132)
  expect(cartPosition(0)).toBe(0)
 })
 it('rejects sowing under buildings and clamps near-edge touches into the path for both crops',()=>{
  for(const wheat of [false,true]){
   const farm=initial()
   expect(plant(farm,10,35,wheat)).not.toBe('')
   expect(farm.water).toBe(5)
   expect(plant(farm,26,35,wheat)).toBe('')
   const patch=(wheat?farm.wheat:farm.grass).at(-1)!
   const safe={x:patch.x,y:patch.y}
   keepOnPath(safe)
   expect({x:patch.x,y:patch.y}).toEqual(safe)
   expect(farm.water).toBe(4)
  }
 })
})
