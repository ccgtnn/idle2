import {describe,it,expect} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {archetypes,cards} from '../src/modules/cards/index'
import {catalog,dispatch,startBattle,ownedSets,availableCards,validateDeck,trainingDeck,previewRoster,pairedHero,aims,type Battle,type Side,type Slot,type Target,type Unit,type Command,type Catalog,type UnitCard} from '../src/modules/cards/index'
import {v17Cards,v17Ids} from '../src/modules/cards/hero-sets-v17'
import {planFx} from '../src/modules/cards/fx/plan'
const at=(side:Side,slot:Slot):Target=>({kind:'unit',side,slot})
const hero=(side:Side):Target=>({kind:'hero',side})
const row=(side:Side,n:0|1):Target=>({kind:'row',side,row:n})
function unit(id:string,uid:number,extra:Partial<Unit>={}):Unit{
 const c=catalog[id] as UnitCard
 return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0,...(c.ward?{ward:true as const}:{}),...extra}
}
function fixture(...ids:string[]):Battle{
 const b=startBattle(catalog,[ids,Array(20).fill('cultist')],{seed:15})
 b.sides[0].mana=30;b.sides[0].maxMana=10
 b.sides[0].hand=ids.map(card=>({uid:b.nextId++,card}))
 b.sides[0].deck=Array(15).fill('ice-bead')
 return b
}
function act(b:Battle,a:Command,c:Catalog=catalog){
 const previous=JSON.stringify(b),r=dispatch(c,b,a)
 expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason)
 expect(JSON.stringify(b)).toBe(previous)
 expect(dispatch(c,b,a)).toEqual(r)
 return r.state
}
function cast(b:Battle,id:string,slot?:Slot,target?:Target,c:Catalog=catalog){
 return act(b,{kind:'play',side:b.active,hand:b.sides[b.active].hand.find(h=>h.card===id)!.uid,slot,target},c)
}
const end=(b:Battle)=>act(b,{kind:'end',side:b.active})
describe('V0.17 collection',()=>{
 it('has six disjoint SSR packages and 30 unique collectible cards',()=>{
  expect(v17Cards).toHaveLength(30);expect(new Set(v17Cards.map(c=>c.art)).size).toBe(30)
  for(const id of v17Ids){
   const roster=[{id,stars:4}],s=ownedSets(catalog,roster)[0]
   expect(s.entries.slice(0,5).map(e=>e.card.unlockAt)).toEqual([0,1,2,3,4])
   expect(availableCards(catalog,roster)).toHaveLength(5)
   expect(s.hero.rarity).toBe('legendary');expect(s.hero.mana).toBeGreaterThanOrEqual(6)
   expect(availableCards(catalog,[{id,stars:1}])).toHaveLength(2)
   const solo=trainingDeck(roster,id)
   expect(solo).toHaveLength(9);expect(validateDeck(catalog,roster,solo)).toBeNull()
   const pair=trainingDeck(previewRoster,id,undefined,true)
   for(const c of v17Cards.filter(c=>c.hero===id||c.hero===pairedHero(id)))expect(pair).toContain(c.id)
  }
 })
 it.each(v17Cards.map(c=>[c.id,c] as const))('plays %s without its partner, preserving deterministic state',(_id,c)=>{
  const b=fixture(c.id)
  b.sides[0].board[7]=unit('cultist',100,{health:1,maxHealth:3})
  b.sides[0].health=12
  b.sides[1].board[2]=unit('cultist-guard',101)
  const a:Command={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:c.type==='unit'?0:undefined,target:c.aim?aims(b,0,c.aim)[0]:undefined}
  const n=act(b,a)
  expect(n.sides[0].mana).toBe(30-c.mana)
  expect(planFx(catalog,{before:b,after:n,command:a}).commit).toBeGreaterThanOrEqual(0)
 })
})
describe('Complete roster',()=>{
 it('covers every actual cast ID and every SSR exactly once in an archetype',()=>{
  expect(new Set(previewRoster.map(h=>h.id))).toEqual(new Set(castIds))
  expect(new Set(cards.flatMap(c=>c.hero?[c.hero]:[]))).toEqual(new Set(castIds))
  expect(archetypes.flatMap(a=>a.heroes).sort()).toEqual(castIds.filter(id=>pool[id].rank==='SSR').sort())
  for(const id of castIds){
   const s=ownedSets(catalog,[{id,stars:18}])[0],rank=pool[id].rank
   expect(s.entries.length).toBeGreaterThanOrEqual(id==='ssr46'?7:rank==='SSR'?5:2)
   expect(s.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:s.entries.length},(_,i)=>i))
   expect(s.hero.rarity).toBe(rank==='SSR'?'legendary':rank==='SR'?'epic':'rare')
  }
 })
})
describe('Suppression, wards and mana flow',()=>{
 it('permanently reduces base attack to zero and affects only the selected enemy row',()=>{
  let b=fixture('binding-rings','gravity-stone','gravity-well')
  b.sides[0].board[0]=unit('tiger',100)
  b.sides[1].board[0]=unit('tiger',101,{attack:3})
  b.sides[1].board[1]=unit('tiger',102,{attack:1,tempAttack:3})
  b.sides[1].board[4]=unit('tiger',103,{attack:2})
  b=cast(b,'binding-rings',undefined,row(1,0))
  expect(b.sides[1].board[0]).toMatchObject({attack:1,health:5})
  expect(b.sides[1].board[1]).toMatchObject({attack:0,health:5,tempAttack:3})
  expect(b.sides[1].board[4]).toMatchObject({attack:2,health:6})
  b=cast(b,'gravity-stone',undefined,at(1,0));expect(b.sides[1].board[0]?.attack).toBe(0)
  b=cast(b,'gravity-well',undefined,row(1,0))
  expect(b.sides[1].board[0]?.health).toBe(3);expect(b.sides[1].board[1]?.health).toBe(5)
  expect(b.sides[0].board[0]?.attack).toBe(5)
  b=end(end(b));expect(b.sides[1].board[0]?.attack).toBe(0)
 })
 it('Nella selects only enemies with current attack at most two; Astraya weakens before dealing damage',()=>{
  let b=fixture('ssr17','ssr41')
  b.sides[1].board[0]=unit('tiger',100,{attack:4,health:6})
  b.sides[1].board[1]=unit('tiger',101,{attack:7,health:6})
  b.sides[1].board[2]=unit('tiger',102,{attack:3,health:6,tempAttack:4})
  b=cast(b,'ssr17',0);b=end(b)
  expect(b.sides[1].board[0]?.health).toBe(4)
  expect(b.sides[1].board[1]?.health).toBe(6)
  expect(b.sides[1].board[2]?.health).toBe(6)
  b=end(b);b.sides[0].mana=10
  b=cast(b,'ssr41',1)
  expect(b.sides[1].board[0]?.health).toBe(1)
  expect(b.sides[1].board[1]?.health).toBe(6)
  expect(b.sides[1].board[2]?.health).toBe(3)
 })
 it('ward absorbs exactly one positive hit before armor; reapplying a ward does not stack',()=>{
  let b=fixture('pearl-shell','jade-shell','opalescent-shell')
  b=cast(b,'pearl-shell');expect(b.sides[0].board[0]).toMatchObject({card:'pearl-spirit',ward:true})
  b=cast(b,'jade-shell',undefined,at(0,0))
  expect(b.events.filter(e=>e.type==='ward')).toHaveLength(0)
  b=cast(b,'opalescent-shell',undefined,at(0,0))
  b.sides[0].board[0]!.armor=2
  b=end(b);b.sides[1].mana=10;b.sides[1].hand=[{uid:500,card:'ice-crack'},{uid:501,card:'ice-crack'}]
  const a:Command={kind:'play',side:1,hand:500,target:at(0,0)}
  const n=act(b,a)
  expect(n.sides[0].board[0]).toMatchObject({health:2,armor:2})
  expect(n.sides[0].board[0]?.ward).toBeUndefined()
  expect(n.events).toContainEqual(expect.objectContaining({type:'wardBreak',amount:2,target:at(0,0)}))
  expect(planFx(catalog,{before:b,after:n,command:a}).cues).toContainEqual(expect.objectContaining({at:'unit-0-0',kind:'wardBreak'}))
  b=cast(n,'ice-crack',undefined,at(0,0))
  expect(b.sides[0].board[0]).toMatchObject({health:2,armor:0})
 })
 it('ward blocks combat damage and associated freeze, but ordinary retaliation and defended still work',()=>{
  let b=fixture()
  b.sides[0].board[0]=unit('frost-guard',100);b.sides[1].board[0]=unit('jade-protector',101)
  b=act(b,{kind:'attack',side:0,slot:0,target:at(1,0)})
  expect(b.sides[1].board[0]).toMatchObject({health:4,frozenUntil:0})
  expect(b.sides[1].board[0]?.ward).toBeUndefined()
  expect(b.sides[0].board[0]?.health).toBe(1)
 })
 it('ward absorbs a poison tick but does not erase poison or prevent automatic status decay',()=>{
  let b=fixture()
  b.sides[0].board[0]=unit('jade-protector',100,{poison:2})
  b=end(b)
  expect(b.sides[0].board[0]).toMatchObject({health:4,poison:1})
  expect(b.sides[0].board[0]?.ward).toBeUndefined()
  expect(b.events.some(e=>e.type==='wardBreak')).toBe(true)
  b=end(end(b));expect(b.sides[0].board[0]?.health).toBe(3)
 })
 it('execution and sacrifice bypass a ward; movement preserves a ward and instance',()=>{
  let b=fixture('finish-strike','tide-route','ritual-knot')
  b.sides[1].board[0]=unit('jade-protector',101,{health:2,armor:5})
  b.sides[0].board[0]=unit('jade-herbalist',110)
  b=cast(b,'finish-strike',undefined,at(1,0))
  expect(b.sides[1].board[0]).toBeNull()
  expect(b.events.some(e=>e.type==='wardBreak')).toBe(false)
  b=cast(b,'tide-route',undefined,at(0,0))
  expect(b.sides[0].board[4]).toMatchObject({uid:110,ward:true})
  b=cast(b,'ritual-knot',undefined,at(0,4));expect(b.sides[0].board[4]).toBeNull();expect(b.events.some(e=>e.type==='sacrifice')).toBe(true)
 })
 it('Meilin and Kora grant wards only to living unwarded allies, with no stacking or enemy protection',()=>{
  let b=fixture('ssr21','ssr28','coral-refuge')
  b.sides[0].board[0]=unit('tiger',101,{health:2})
  b.sides[0].board[1]=unit('cultist',102,{ward:true})
  b.sides[1].board[0]=unit('cultist',110)
  b=cast(b,'ssr21',2)
  expect(b.sides[0].board[0]).toMatchObject({health:4,ward:true})
  expect(b.events.filter(e=>e.type==='ward')).toHaveLength(1)
  b=cast(b,'ssr28',3)
  expect(b.sides[0].board.slice(0,4).every(u=>u?.ward)).toBe(true)
  expect(b.events.filter(e=>e.type==='ward')).toHaveLength(1)
  delete b.sides[0].board[0]!.ward;delete b.sides[0].board[1]!.ward;delete b.sides[0].board[2]!.ward
  b=cast(b,'coral-refuge')
  expect(b.events.filter(e=>e.type==='ward')).toHaveLength(2)
  expect(b.sides[1].board[0]?.ward).toBeUndefined()
 })
 it('Liora restores only current mana, and one spell reaction per actual spell, not a hero power or summon',()=>{
  let b=fixture('ssr19','mana-vial','well-of-light','mana-gardener')
  b.sides[0].mana=10
  b=cast(b,'ssr19',0);expect(b.sides[0].mana).toBe(6);expect(b.sides[0].maxMana).toBe(10)
  b=cast(b,'mana-vial');expect(b.sides[0].mana).toBe(8)
  b=cast(b,'well-of-light');expect(b.sides[0].mana).toBe(7)
  expect(b.sides[0].board[1]?.card).toBe('light-wisp')
  b=cast(b,'mana-gardener',2);expect(b.sides[0].mana).toBe(6)
  b=act(b,{kind:'heroPower',side:0,target:hero(1)});expect(b.sides[0].mana).toBe(4)
  expect(b.events.some(e=>e.type==='restoreMana')).toBe(false)
 })
 it('Helga rewards other creatures played from hand, not summoned tokens or herself; capped at maxMana',()=>{
  let b=fixture('ssr50','mana-crystal','arcane-guard','well-of-light')
  b.sides[0].mana=10
  b=cast(b,'ssr50',0);expect(b.sides[0].mana).toBe(5);expect(b.sides[0].armor).toBe(2)
  b=cast(b,'mana-crystal');expect(b.sides[0].mana).toBe(6)
  b=cast(b,'arcane-guard',1);expect(b.sides[0].mana).toBe(6)
  b=cast(b,'well-of-light');expect(b.sides[0].mana).toBe(4)
  b.sides[0].mana=9;b.sides[0].hand=[{uid:700,card:'mana-vial'}]
  b=cast(b,'mana-vial');expect(b.sides[0].mana).toBe(10);expect(b.sides[0].maxMana).toBe(10)
  expect(b.events.filter(e=>e.type==='restoreMana')).toHaveLength(1)
 })
})
