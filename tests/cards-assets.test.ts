import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {describe,expect,it} from 'vitest'
import {cards,campaignStages,heroPowers} from '../src/modules/cards/index'
describe('Cards visual assets',()=>{
 it('all units, spells, weapons and secrets resolve to actual portrait assets',()=>{
  for(const card of cards)expect(existsSync(resolve('art/cards',card.art+'.webp')),card.id).toBe(true)
 })
 it('every boss and ability has an image asset',()=>{
  for(const stage of campaignStages){
   expect(existsSync(resolve('art/cards',stage.art+'.webp'))).toBe(true)
   const art=heroPowers[stage.power].art
   expect(existsSync(resolve('art/cards',art+'.webp'))||existsSync(resolve('art/cards/hero-tools',art+'.webp'))).toBe(true)
  }
 })
 it('every collectible has a distinct portrait',()=>{
  const art=cards.filter(c=>c.hero).map(c=>c.art)
  expect(new Set(art).size).toBe(art.length)
 })
})
