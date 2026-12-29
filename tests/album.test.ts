import {expect,test} from 'vitest'
import {album as all,catalog,factions,portrait,photo} from '../src/apps/progress/album'
import {pool} from '../src/core/cast'

test('SSR catalog numbers, factions and playable portraits',()=>{
 const album=all.filter(c=>c.rank==="SSR")
 expect(album.map(c=>c.number)).toEqual(Array.from({length:50},(_,i)=>i+1))
 expect(new Set(album.map(c=>c.name)).size).toBe(50)
 for(const faction of factions)expect(album.filter(c=>c.faction===faction)).toHaveLength(10)
 expect(album[46]).toMatchObject({name:'Кицуна',kind:'рыжая лисица',role:'Перенос эффектов'})
 expect(album.every(c=>c.src)).toBe(true)
 expect(new Set(album.filter(c=>c.src).map(c=>c.src)).size).toBe(album.filter(c=>c.src).length)
 for(const c of album)if(c.id){
  expect(pool[c.id].name).toBe(c.name)
  expect(pool[c.id].rank).toBe('SSR')
 }
 expect(portrait('cel')).toBeTruthy()
 expect(portrait('tiger')).toBeTruthy()
})

test('SR and R portraits and faction distribution',()=>{
 expect(new Set(all.map(c=>c.src)).size).toBe(70)
 expect(all.every(c=>c.src)).toBe(true)
 for(const [rank,count] of [['SR',3],['R',2]] as const){
  const cards=all.filter(c=>c.rank===rank)
  expect(cards.map(c=>c.number)).toEqual(Array.from({length:4*count},(_,i)=>i+1))
  expect(factions.map(f=>cards.filter(c=>c.faction===f).length)).toEqual([count,count,count,count,0])
 }
 expect(all.filter(c=>c.id)).toHaveLength(Object.keys(pool).length)
 for(const id of ['wolf','cat','fox'] as const){
  expect(all.find(c=>c.id===id)).toMatchObject({name:pool[id].name,rank:pool[id].rank})
  expect(portrait(id)).toBeTruthy()
 }
})

test('numbers may repeat across rarities, independent of faction size',()=>{
 const rows=catalog([ [1,'А','фея','x',factions[4],'R'],[1,'Б','нага','y',factions[4],'SR'] ])
 expect(rows.map(c=>c.key)).toEqual(['R:1','SR:1'])
 expect(rows.every(c=>c.faction===factions[4])).toBe(true)
})

import {kits,skillSlots} from '../src/modules/heroes'
test('each album portrait has its own full combat kit',()=>{
 expect(Object.keys(kits).sort()).toEqual(all.map(c=>c.name).sort())
 for(const c of all){
  expect(kits[c.name]).toHaveLength(skillSlots.length+1)
  expect(kits[c.name].every(x=>x.trim())).toBe(true)
 }
 expect(new Set(all.map(c=>kits[c.name][5].split(' — ')[0])).size).toBe(70)
})

test('all 70 stable game IDs agree with portraits, skill kits and combat identities',async()=>{
 const {catalog:units}=await import('../src/modules/battle')
 const {roster,kits}=await import('../src/modules/heroes')
 expect(new Set(all.map(c=>c.id)).size).toBe(70)
 for(const [index,c] of all.entries()){
  expect(units[index].slice(0,3)).toEqual([c.name,kits[c.name][0],c.rank])
  expect(roster[c.id].combatRole).toBe(units[index][1])
  expect(portrait(c.id)).toBe(c.src)
 }
})

test('each heroine has a distinct second portrait',()=>{
 const variants=all.map(c=>photo(c.id))
 expect(variants.every(Boolean)).toBe(true)
 expect(new Set([...variants,...all.map(c=>c.src)]).size).toBe(140)
})
