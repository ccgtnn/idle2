import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v25Cards} from '../src/modules/cards/hero-sets-v25'
import {catalog,cards,ownedSets,availableCards,previewRoster,expandedPreviewRoster,trainingDeck,validateDeck,addDeckCard,freshDraft,emptyDeckBook,dispatch,startBattle,aims,type Battle,type Unit,type UnitCard,type Command,type Card} from '../src/modules/cards/index'

const unit=(id:string,uid:number,extra:Partial<Unit>={}):Unit=>{
 const c=catalog[id] as UnitCard
 return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0,...extra}
}
function setup(id:string){
 const b=startBattle(catalog,[[id,...Array(12).fill('ice-bead')],Array(12).fill('cultist')],{shuffle:false})
 b.sides[0].mana=b.sides[0].maxMana=10
 b.sides[0].hand=[{uid:b.nextId++,card:id}]
 b.sides[0].deck=['ice-bead','frost-fox','ice-crack']
 b.sides[0].health=12
 b.sides[0].board[7]=unit('tiger',b.nextId++,{health:2})
 b.sides[1].board[2]=unit('tiger',b.nextId++,{health:8,maxHealth:8})
 b.sides[1].board[3]=unit('tiger',b.nextId++,{health:6,maxHealth:6})
 b.sides[1].board[5]=unit('tiger',b.nextId++,{health:6,maxHealth:6})
 return b
}
function act(b:Battle,cmd:Command){
 const old=structuredClone(b),r=dispatch(catalog,b,cmd)
 expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason)
 expect(b).toEqual(old);expect(dispatch(catalog,b,cmd)).toEqual(r)
 return r.state
}
function play(b:Battle,c:Card){
 return act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:c.type==='unit'?0:undefined,target:c.aim?aims(b,0,c.aim)[0]:undefined})
}
const enemy=(slot:2|3|5)=>({kind:'unit',side:1,slot} as const)
describe('V0.25 star collection',()=>{
 it('completes all twelve SR sets and adds six SSR fifth-star unlocks',()=>{
  expect(v25Cards).toHaveLength(12)
  expect(v25Cards.filter(c=>c.unlockAt===5)).toHaveLength(6)
  expect(v25Cards.filter(c=>c.unlockAt===4)).toHaveLength(6)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(364)
  for(const id of castIds){
   const set=ownedSets(catalog,[{id,stars:99}])[0]
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   if(pool[id].rank==='SR')expect(set.entries).toHaveLength(5)
   expect(set.entries.length).toBeLessThanOrEqual(set.cap+1)
  }
  expect(availableCards(catalog,previewRoster)).toHaveLength(291)
  expect(availableCards(catalog,expandedPreviewRoster)).toHaveLength(cards.filter(c=>c.hero).length)
 })
 it.each(v25Cards)('$name unlocks only at the right star and works without a partner',c=>{
  const id=c.hero!,star=c.unlockAt!,before=[{id,stars:star-1}],after=[{id,stars:star}]
  expect(availableCards(catalog,before).some(x=>x.id===c.id)).toBe(false)
  expect(availableCards(catalog,after).some(x=>x.id===c.id)).toBe(true)
  expect(validateDeck(catalog,before,[c.id])).not.toBeNull()
  expect(validateDeck(catalog,after,[c.id])).toBeNull()
  const draft=freshDraft(emptyDeckBook())
  expect(addDeckCard(catalog,before,draft,c.id)).toEqual(draft)
  expect(addDeckCard(catalog,after,draft,c.id).cards).toEqual([c.id])
  const deck=trainingDeck(after,id)
  expect(deck).toContain(c.id);expect(validateDeck(catalog,after,deck)).toBeNull()
  expect(play(setup(c.id),c).sides[0].mana).toBe(10-c.mana)
  expect(c.rarity).toBe(star>=4?'epic':'rare')
 })
})
describe('V0.25 shared effects',()=>{
 it('soul vessel reacts to explicit sacrifice but not ordinary casualties',()=>{
  let b=play(setup('soul-vessel'),catalog['soul-vessel'])
  b.sides[0].hand=[{uid:b.nextId++,card:'spirit-campfire'}]
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
  expect(b.sides[0].board[0]).toMatchObject({attack:3,maxHealth:6,health:6})
  expect(b.sides[0].health).toBe(13)
  expect(b.sides[0].board.filter(u=>u?.card==='fox-wisp')).toHaveLength(2)
  expect(b.sides[0].grave).toContain('tiger')
  expect(b.events.filter(e=>e.type==='sacrifice')).toHaveLength(1)
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  b=act(b,{kind:'end',side:0})
  b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:1}})
  expect(b.sides[0].board[0]).toMatchObject({attack:3,maxHealth:6})
  expect(b.sides[0].health).toBe(13)
 })
 it('campfire respects capacity, including full board and armored sacrifice',()=>{
  for(const vacancies of [0,1,2]){
   let b=setup('spirit-campfire')
   for(let i=0;i<7-vacancies;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
   b.sides[0].board[7]!.armor=10
   b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
   expect(b.sides[0].board.filter(u=>u?.card==='fox-wisp')).toHaveLength(vacancies)
   expect(b.sides[0].board[7]).toBeNull()
   expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  }
 })
 it('crossbow equips an independent weapon and smith preserves attack while adding durability',()=>{
  let b=play(setup('moon-crossbow'),catalog['moon-crossbow'])
  expect(b.sides[0].weapon).toMatchObject({id:'moon-crossbow',attack:4,durability:2})
  b.sides[0].hand=[{uid:b.nextId++,card:'garrison-smith'}]
  b=play(b,catalog['garrison-smith'])
  expect(b.sides[0].weapon).toMatchObject({attack:4,durability:3})
  expect(b.sides[0].armor).toBe(3)
  b=play(setup('garrison-smith'),catalog['garrison-smith'])
  expect(b.sides[0].armor).toBe(3);expect(b.sides[0].weapon).toBeNull()
 })
 it('falcon summons on death only, after the dead slot is freed',()=>{
  let b=play(setup('dawn-falcon'),catalog['dawn-falcon'])
  expect(b.sides[0].board.filter(u=>u?.card==='wind-scout')).toHaveLength(0)
  b=act(b,{kind:'end',side:0})
  b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
  expect(b.sides[0].board.filter(u=>u?.card==='wind-scout')).toHaveLength(2)
  expect(b.sides[0].grave).toContain('dawn-falcon')
 })
 it('grove wings summon up to twice and heal only allies',()=>{
  let b=play(setup('grove-wings'),catalog['grove-wings'])
  expect(b.sides[0].board.filter(u=>u?.card==='grove-spirit')).toHaveLength(2)
  expect(b.sides[0].board[7]?.health).toBe(4)
  expect(b.sides[1].board[2]?.health).toBe(8)
  b=setup('grove-wings');for(let i=0;i<6;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
  b=play(b,catalog['grove-wings'])
  expect(b.sides[0].board.filter(u=>u?.card==='grove-spirit')).toHaveLength(1)
  expect(b.sides[0].board.filter(Boolean)).toHaveLength(8)
 })
 it('pack leader buffs only other allies in its own row after a kill',()=>{
  let b=setup('pack-leader')
  b.sides[0].board[1]=unit('tiger',b.nextId++)
  b.sides[0].board[4]=unit('tiger',b.nextId++)
  Object.assign(b.sides[1].board[2]!,{attack:1,health:2})
  b=play(b,catalog['pack-leader'])
  b=act(b,{kind:'attack',side:0,slot:0,target:enemy(2)})
  expect(b.sides[0].board[0]?.attack).toBe(3)
  expect(b.sides[0].board[1]?.attack).toBe(6)
  expect(b.sides[0].board[4]?.attack).toBe(5)
  expect(b.sides[0].board[7]?.attack).toBe(5)
 })
 it('steel rift strips only target armor before damage',()=>{
  let b=setup('steel-rift');b.sides[1].board[2]!.armor=5;b.sides[1].board[3]!.armor=4
  b=play(b,catalog['steel-rift'])
  expect(b.sides[1].board[2]).toMatchObject({health:5,armor:0})
  expect(b.sides[1].board[3]).toMatchObject({health:6,armor:4})
 })
 it('herbal charm revives only a real affordable creature without replaying deploy',()=>{
  let b=setup('herbal-charm')
  b.sides[0].grave=['tiger','wind-scout','frost-fox']
  b=play(b,catalog['herbal-charm'])
  expect(b.sides[0].board.some(u=>u?.card==='frost-fox')).toBe(true)
  expect(b.sides[0].grave).toEqual(['tiger','wind-scout'])
  expect(b.sides[1].board[2]?.frozenUntil).toBe(0)
  expect(b.sides[0].health).toBe(15)
 })
 it('honey pantry draws two then buffs units, including drawn units, and heals hero',()=>{
  let b=setup('honey-pantry')
  b.sides[0].hand.push({uid:b.nextId++,card:'tiger',healthBonus:2},{uid:b.nextId++,card:'ice-crack'})
  b=play(b,catalog['honey-pantry'])
  expect(b.sides[0].hand.map(h=>[h.card,h.healthBonus])).toEqual([['tiger',3],['ice-crack',undefined],['ice-bead',undefined],['frost-fox',1]])
  expect(b.sides[0].health).toBe(14)
 })
 it('ambush haze triggers once after enemy unit deployment, not on spells',()=>{
  let b=play(setup('ambush-haze'),catalog['ambush-haze'])
  expect(b.sides[0].secrets).toContain('ambush-haze')
  b=act(b,{kind:'end',side:0})
  b.sides[1].mana=b.sides[1].maxMana=10
  b.sides[1].hand=[{uid:b.nextId++,card:'wild-growth'},{uid:b.nextId++,card:'tiger'}]
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid})
  expect(b.sides[0].secrets).toContain('ambush-haze')
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid,slot:0})
  expect(b.sides[1].board[0]?.attack).toBe(3)
  expect(b.sides[1].board[0]?.frozenUntil).toBeGreaterThan(0)
  expect(b.sides[0].secrets).toHaveLength(0)
  expect(b.events.filter(e=>e.type==='secretReveal')).toHaveLength(1)
 })
 it('waterfall heals creatures up to maximum and gives only hero armor',()=>{
  let b=setup('spring-waterfall')
  b.sides[0].board[4]=unit('tiger',b.nextId++,{health:5})
  b=play(b,catalog['spring-waterfall'])
  expect(b.sides[0].board[7]?.health).toBe(5)
  expect(b.sides[0].board[4]?.health).toBe(6)
  expect(b.sides[0].board[7]?.armor).toBe(0)
  expect(b.sides[0].armor).toBe(3);expect(b.sides[0].health).toBe(12)
 })
})
