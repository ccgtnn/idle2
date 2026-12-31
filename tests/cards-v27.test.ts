import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v27Cards} from '../src/modules/cards/hero-sets-v27'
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
describe('V0.27 star collection',()=>{
 it('adds six archetype rewards without changing SR or R',()=>{
  expect(v27Cards).toHaveLength(12)
  expect(new Set(cards.map(c=>c.id)).size).toBe(cards.length)
  expect(v27Cards.filter(c=>c.unlockAt===6)).toHaveLength(11)
  expect(v27Cards.filter(c=>c.unlockAt===8).map(c=>c.hero)).toEqual(["ssr46"])
  expect(v27Cards.every(c=>c.hero&&pool[c.hero].rank==='SSR')).toBe(true)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(390)
  for(const id of castIds){
   const set=ownedSets(catalog,[{id,stars:99}])[0]
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   if(pool[id].rank==='SR')expect(set.entries).toHaveLength(5)
   if(pool[id].rank==='SSR')expect(set.entries.length).toBeGreaterThanOrEqual(6)
   if(pool[id].rank==='R')expect(set.entries).toHaveLength(2)
   expect(set.entries.length).toBeLessThanOrEqual(set.cap+1)
  }
  expect(availableCards(catalog,previewRoster)).toHaveLength(291)
  expect(availableCards(catalog,expandedPreviewRoster)).toHaveLength(cards.filter(c=>c.hero).length)
 })
 it.each(v27Cards)('$name unlocks only at the right star and works without a partner',c=>{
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
describe('V0.27 shared effects',()=>{
 it('nursery summons only available spaces, with extra elemental only for a frozen enemy',()=>{
  for(const frozen of [false,true])for(const free of [0,1,2,3,7]){
   let b=setup('ice-nursery')
   for(let i=free;i<7;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
   if(frozen)b.sides[1].board[2]!.frozenUntil=1
   b=play(b,catalog['ice-nursery'])
   expect(b.sides[0].board.filter(u=>u?.card==='ice-elemental')).toHaveLength(Math.min(free,frozen?3:2))
  }
 })
 it('tide freezes one enemy and draws two cards',()=>{
  const b=play(setup('frozen-tide'),catalog['frozen-tide'])
  expect(b.sides[1].board[2]?.frozenUntil).toBeGreaterThan(0)
  expect(b.sides[1].board[3]?.frozenUntil).toBe(0)
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead','frost-fox'])
 })
 it('familiar hits on deploy and only fire spells trigger additional damage',()=>{
  let b=setup('cinder-lizard')
  b.sides[1].board[3]=b.sides[1].board[5]=null
  b=play(b,catalog['cinder-lizard'])
  expect(b.sides[1].board[2]?.health).toBe(6)
  b.sides[0].hand.push({uid:b.nextId++,card:'ice-bead'},{uid:b.nextId++,card:'fire-spark'})
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:enemy(2)})
  expect(b.sides[1].board[2]?.health).toBe(6)
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:enemy(2)})
  expect(b.sides[1].board[2]?.health).toBe(3)
  b=setup('cinder-lizard');b.sides[1].board.fill(null)
  b=play(b,catalog['cinder-lizard'])
  expect(b.sides[1].health).toBe(24)
 })
 it('breaker removes armor from both enemy rows but not either hero or allied units',()=>{
  let b=setup('obsidian-breaker')
  for(const i of [2,3,5])b.sides[1].board[i]!.armor=4
  b.sides[0].board[7]!.armor=3;b.sides[1].armor=4;b.sides[0].armor=2
  b=play(b,catalog['obsidian-breaker'])
  expect([2,3,5].map(i=>b.sides[1].board[i]?.armor)).toEqual([0,0,0])
  expect([2,3,5].map(i=>b.sides[1].board[i]?.health)).toEqual([8,6,6])
  expect(b.sides[0].board[7]?.armor).toBe(3)
  expect(b.sides.map(s=>s.armor)).toEqual([2,4])
 })
 it('root snare waits for an enemy unit and cannot lower its attack below zero',()=>{
  let b=play(setup('root-snare'),catalog['root-snare'])
  expect(b.sides[0].secrets).toEqual(['root-snare'])
  b=act(b,{kind:'end',side:0})
  b.sides[1].mana=b.sides[1].maxMana=10
  b.sides[1].hand=[{uid:b.nextId++,card:'ice-bead'},{uid:b.nextId++,card:'cultist'}]
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
  expect(b.sides[0].secrets).toEqual(['root-snare'])
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid,slot:0})
  expect(b.sides[1].board[0]?.attack).toBe(0)
  expect(b.sides[0].secrets).toEqual([])
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
 })
 it('silver reflection waits for enemy spell, triggers once, and still obeys duplicate and capacity limits',()=>{
  let b=setup('silver-reflection')
  b.sides[0].secrets=['mirror-wall','false-trail','snare-thread']
  expect(dispatch(catalog,b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid}).ok).toBe(false)
  b.sides[0].secrets=['silver-reflection']
  expect(dispatch(catalog,b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid}).ok).toBe(false)
  b.sides[0].secrets=[]
  b=play(b,catalog['silver-reflection'])
  b=act(b,{kind:'end',side:0})
  b.sides[1].mana=b.sides[1].maxMana=10
  b.sides[1].hand=[{uid:b.nextId++,card:'cultist'},{uid:b.nextId++,card:'ice-bead'},{uid:b.nextId++,card:'ice-bead'}]
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid,slot:0})
  expect(b.sides[0].armor).toBe(0)
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
  expect(b.sides[0].armor).toBe(3)
  expect(b.sides[0].secrets).toEqual([])
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
  expect(b.sides[0].armor).toBe(3)
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
 })
 it('double image copies original card without removing the enemy or overwriting stats',()=>{
  let b=setup('double-image');b.sides[1].board[2]!.attack=1
  const uid=b.sides[1].board[2]!.uid
  b=play(b,catalog['double-image'])
  expect(b.sides[0].hand).toHaveLength(1)
  expect(b.sides[0].hand[0]).toMatchObject({card:'tiger',copied:true})
  expect(b.sides[1].board[2]).toMatchObject({uid,attack:0,health:8})
  expect(b.sides[1].board[3]?.attack).toBe(5)
 })
 it('thief copies without removing the enemy hand; only playing an actual copy heals',()=>{
  let b=setup('moonlight-thief')
  b.sides[1].hand=[{uid:b.nextId++,card:'cultist'}]
  const hand=structuredClone(b.sides[1].hand)
  b=play(b,catalog['moonlight-thief'])
  expect(b.sides[1].hand).toEqual(hand)
  expect(b.sides[0].hand[0]).toMatchObject({card:'cultist',copied:true})
  b.sides[0].hand.push({uid:b.nextId++,card:'cultist'})
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[1].uid,slot:1})
  expect(b.sides[0].health).toBe(12)
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:2})
  expect(b.sides[0].health).toBe(14)
  b=setup('moonlight-thief');b.sides[1].hand=[]
  b=play(b,catalog['moonlight-thief']);expect(b.sides[0].hand).toEqual([])
 })
 it('warden dies once and summons no more cultists than fit',()=>{
  for(const full of [false,true]){
   let b=setup('veiled-warden')
   if(full)for(let i=1;i<7;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
   b=play(b,catalog['veiled-warden']);b=act(b,{kind:'end',side:0})
   b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
   expect(b.sides[0].cultistsFallen).toBe(1)
   expect(b.sides[0].board.filter(u=>u?.card==='cultist-echo')).toHaveLength(full?1:2)
   expect(b.events.filter(e=>e.type==='death'&&e.card==='veiled-warden')).toHaveLength(1)
  }
 })
 it('altar counts fallen friendly cultists up to five damage and summons independently',()=>{
  for(const fallen of [0,1,4,20]){
   let b=setup('violet-altar');b.sides[0].cultistsFallen=fallen;b.sides[1].cultistsFallen=20
   b=play(b,catalog['violet-altar'])
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(5,2+Math.floor(fallen/2)))
   expect(b.sides[0].board.filter(u=>u?.card==='cultist-echo')).toHaveLength(1)
  }
 })
 it('lantern always draws and heals hero, heals allies only in the original singleton deck',()=>{
  for(const unique of [false,true]){
   let b=setup('hope-lantern');b.sides[0].uniqueDeck=unique
   b=play(b,catalog['hope-lantern'])
   expect(b.sides[0].health).toBe(15)
   expect(b.sides[0].board[7]?.health).toBe(unique?5:2)
   expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  }
 })
 it('automaton restores two mana only in singleton, without changing maximum mana',()=>{
  for(const unique of [false,true]){
   let b=setup('prism-automaton');b.sides[0].uniqueDeck=unique
   b=play(b,catalog['prism-automaton'])
   expect(b.sides[0].mana).toBe(unique?8:6)
   expect(b.sides[0].maxMana).toBe(10)
   expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  }
 })
})
