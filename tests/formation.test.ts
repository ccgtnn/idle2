import {expect, test} from 'vitest'
import {arrange, encounters, place, restore, strength, training, type Book} from '../src/apps/game/expedition/formation'
import {Fight, simulate} from '../src/modules/battle'
import {ids, start, stats} from '../src/modules/heroes'

const book:Book = {cel:start(), tiger:{...start(),level:7,stars:2}, cat:start(), fox:start(), wolf:start()}

test('autofill, swap, move and removal preserve row and identity, including sparse parties',()=>{
  const original = arrange(book)
  expect(original.slice(0,2)).toEqual(['tiger','wolf'])
  expect(new Set(original)).toEqual(new Set(Object.keys(book)))
  const swapped = place(original,4,'tiger')
  expect(swapped[0]).toBe(original[4])
  expect(swapped[4]).toBe('tiger')
  expect(original[0]).toBe('tiger')
  expect(place(place(swapped,3,null),3,'tiger').slice(3)).toEqual(['tiger',null])
  expect(arrange({cel:start()})).toEqual([null,null,'cel',null,null])
  expect(arrange(Object.fromEntries(ids.map(id=>[id,start()]))).filter(Boolean)).toHaveLength(5)
})

test('stored IDs never grant heroes, reserve enemies or allow duplicate fighters',()=>{
  const slots=restore(book,['wolf','wolf','ssr03',70,'toString'])
  expect(slots).toEqual(['wolf',null,null,null,null])
  expect(restore(book,{})).toEqual(arrange({}))
  expect(()=>training(book,arrange({}),0,false,42)).toThrow()
  expect(()=>training(book,['tiger','tiger',null,null,null],0,false,42)).toThrow()
  expect(()=>training(book,['ssr03',null,null,null,null],0,false,42)).toThrow()
  expect(()=>training(book,slots,99,false,42)).toThrow()
})

test('each of 70 stable IDs enters its exact slot with live growth and no mutable save references',()=>{
  ids.forEach((key,index)=>{
    const state={...start(),level:4,stars:2}
    const input=training({[key]:state},[null,null,null,null,key],0,true,42)
    const u=new Fight(input).units[0]
    expect([u.id,u.slot,u.max,u.atk,u.def,u.speed]).toEqual([index,4,...stats(key,state)])
    state.level++
    expect(input.teams[0][4]?.level).toBe(4)
    expect(training({[key]:state},[null,null,null,null,key],0,true,42).teams[0][4]?.level).toBe(5)
  })
})

test('practice can be replayed for each encounter without touching the roster',()=>{
  const before=structuredClone(book)
  encounters.forEach((_,i)=>{
    const input=training(book,arrange(book),i,false,42)
    expect(simulate(input)).toEqual(simulate(structuredClone(input)))
    expect(book).toEqual(before)
  })
})

test('strength follows live growth and campaign modifiers without altering battle inputs',()=>{
  const [party,enemies]=training(book,arrange(book),3,false,42).teams
  const original=structuredClone(party)
  const score=strength(party)
  expect(strength([null,null,null,null,null])).toBe(0)
  expect(score).toBeGreaterThan(0)
  expect(strength([...party].reverse())).toBe(score)
  expect(strength(party.map(p=>p&&{...p,level:p.level+1}))).toBeGreaterThan(score)
  expect(strength(party.map(p=>p&&{...p,stars:p.stars+1}))).toBeGreaterThan(score)
  expect(party).toEqual(original)
  for(const modifier of [{health:1250},{power:1250}]){
    expect(strength(enemies.map(p=>p&&{...p,...modifier}))).toBeGreaterThan(strength(enemies))
  }
})
