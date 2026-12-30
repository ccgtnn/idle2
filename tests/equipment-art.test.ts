import {expect,it} from 'vitest'
import {equipmentIcon} from '../src/apps/progress/equipment-art'
import {slots,tiers} from '../src/modules/heroes'
import {icon} from '../src/modules/inventory/wallet'

it('selects a distinct illustration for all 24 equipment designs in rarity and slot order',()=>{
 const pictures=tiers.flatMap((_,tier)=>slots.map((_,slot)=>equipmentIcon(slot,tier)))
 expect(new Set(pictures.map(p=>p.backgroundImage+' '+p.backgroundPosition)).size).toBe(24)
 expect(new Set(pictures.map(p=>p.backgroundImage)).size).toBe(2)
 for(let tier=0;tier<tiers.length;tier++)for(let slot=0;slot<slots.length;slot++){
  const p=equipmentIcon(slot,tier)
  expect(p.backgroundImage).toBe(tier<3?"var(--gear-common)":"var(--gear-epic)")
  expect(p.backgroundSize).toBe('400% 300%')
  expect(p.backgroundPosition).toBe((slot*100/3)+'% '+(tier%3*50)+'%')
 }
 expect(equipmentIcon(3)).toEqual(equipmentIcon(3,0))
 expect(equipmentIcon(4,5)).toEqual(icon('ingot'))
})
