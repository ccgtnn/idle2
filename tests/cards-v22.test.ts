import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v22Cards} from '../src/modules/cards/hero-sets-v22'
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
describe('V0.22 star collection',()=>{
 it('adds six SSR fifth-star unlocks and third-star supports for six SR',()=>{
  expect(v22Cards).toHaveLength(12)
  expect(v22Cards.filter(c=>c.unlockAt===5)).toHaveLength(6)
  expect(v22Cards.filter(c=>c.unlockAt===3)).toHaveLength(6)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(328)
  for(const id of castIds){
   const set=ownedSets(catalog,[{id,stars:99}])[0]
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   if(pool[id].rank==='SR')expect(set.entries.length).toBeGreaterThanOrEqual(v22Cards.some(c=>c.hero===id)?4:3)
   expect(set.entries.length).toBeLessThanOrEqual(set.cap+1)
  }
  expect(availableCards(catalog,previewRoster)).toHaveLength(291)
  expect(availableCards(catalog,expandedPreviewRoster)).toHaveLength(cards.filter(c=>c.hero).length)
 })
 it.each(v22Cards)('$name unlocks only at the right star and works without a partner',c=>{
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
describe('V0.22 effects and sidegrade identity',()=>{
 it('copies without stealing or reducing enemy deck, only a played copy grants the sentinel ward',()=>{
  let b=setup('mirror-sentinel'),deck=b.sides[1].deck.slice()
  b=play(b,catalog['mirror-sentinel'])
  expect(b.sides[1].deck).toEqual(deck)
  expect(b.sides[0].hand).toHaveLength(1)
  expect(b.sides[0].hand[0]).toMatchObject({card:'cultist',copied:true})
  expect(b.sides[0].board[0]?.ward).toBeUndefined()
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:1})
  expect(b.sides[0].board[0]?.ward).toBe(true)
  expect(b.sides[0].board[1]?.ward).toBeUndefined()
  b=setup('false-bottom');deck=b.sides[1].deck.slice()
  b=play(b,catalog['false-bottom'])
  expect(b.sides[1].deck).toEqual(deck)
  expect(b.sides[0].hand.map(h=>[h.card,!!h.copied])).toEqual([['cultist',true],['ice-bead',false]])
  expect(b.sides[0].deck).toEqual(['frost-fox','ice-crack'])
 })
 it('summons and buffs only allied cultists; death counter includes the dying cultist and is capped',()=>{
  let b=setup('black-standard')
  b.sides[0].board[6]=unit('oathbound',b.nextId++)
  b=play(b,catalog['black-standard'])
  expect(b.sides[0].board.filter(u=>u?.card==='cultist-echo')).toHaveLength(2)
  expect(b.sides[0].board.filter(u=>u?.card==='cultist-echo').map(u=>u!.attack)).toEqual([2,2])
  expect(b.sides[0].board[6]?.attack).toBe(2);expect(b.sides[0].board[7]?.attack).toBe(catalog.tiger.type==='unit'?catalog.tiger.attack:0)
  for(const fallen of [0,1,5,20]){
   b=setup('silent-acolyte');b.sides[0].cultistsFallen=fallen
   b=play(b,catalog['silent-acolyte']);b=act(b,{kind:'end',side:0})
   const hp=b.sides[1].health
   b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
   expect(b.sides[0].board[0]).toBeNull()
   expect(b.sides[0].cultistsFallen).toBe(fallen+1)
   expect(b.sides[1].health).toBe(hp-Math.min(4,1+Math.floor((fallen+1)/2)))
  }
 })
 it('keeps singleton bonus conditional on the original deck and the row damage local',()=>{
  for(const unique of [false,true]){
   let b=setup('amber-griffin');b.sides[0].uniqueDeck=unique
   b=play(b,catalog['amber-griffin']);expect(!!b.sides[0].board[0]?.ward).toBe(unique)
   b=act(b,{kind:'end',side:0});expect(b.sides[0].health).toBe(14)
   b=setup('prismatic-rift');b.sides[0].uniqueDeck=unique
   for(const i of [2,3,5])b.sides[1].board[i]!.armor=4
   b=play(b,catalog['prismatic-rift'])
   expect(b.sides[1].board[2]).toMatchObject({armor:0,health:unique?5:7})
   expect(b.sides[1].board[3]).toMatchObject({armor:0,health:unique?3:5})
   expect(b.sides[1].board[5]).toMatchObject({armor:4,health:6})
  }
 })
 it('weapon equip, durability and frozen damage use existing engine rules',()=>{
  let b=play(setup('ranger-blade'),catalog['ranger-blade'])
  expect(b.sides[0].weapon).toMatchObject({id:'ranger-blade',attack:2,durability:3})
  b=act(b,{kind:'heroAttack',side:0,target:{kind:'hero',side:1}})
  expect(b.sides[0].weapon?.durability).toBe(2)
  expect(b.sides[1].health).toBe(22)
  for(const frozen of [false,true]){
   b=setup('blizzard-dart');if(frozen)b.sides[1].board[2]!.frozenUntil=1
   b=play(b,catalog['blizzard-dart'])
   expect(b.sides[1].board[2]?.health).toBe(frozen?4:6)
  }
 })
 it('SR creature effects respect health caps, armor, poison and ward',()=>{
  let b=play(setup('compass-crab'),catalog['compass-crab'])
  expect(b.sides[0].board[0]?.armor).toBe(1)
  expect(b.sides[0].hand[0]?.card).toBe('ice-bead')
  b=play(setup('healing-fox'),catalog['healing-fox'])
  expect(b.sides[0].board[7]?.health).toBe(6)
  b=setup('amber-beetle');b.sides[1].board[2]!.attack=1
  b=act(play(b,catalog['amber-beetle']),{kind:'end',side:0})
  b=act(b,{kind:'end',side:1})
  b=act(b,{kind:'attack',side:0,slot:0,target:enemy(2)})
  expect(b.sides[1].board[2]?.poison).toBe(2)
  b=play(setup('silver-guardian'),catalog['silver-guardian'])
  expect(b.sides[0].board[0]?.ward).toBe(true)
  expect((catalog['silver-guardian'] as UnitCard).taunt).toBe(true)
 })
})
