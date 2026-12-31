import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v20Cards} from '../src/modules/cards/hero-sets-v20'
import {catalog,cards,ownedSets,availableCards,previewRoster,expandedPreviewRoster,trainingDeck,validateDeck,addDeckCard,freshDraft,emptyDeckBook,dispatch,startBattle,aims,type Battle,type Unit,type UnitCard,type Command,type Card} from '../src/modules/cards/index'
const unit=(id:string,uid:number,extra:Partial<Unit>={}):Unit=>{
 const c=catalog[id] as UnitCard
 return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0,...extra}
}
function setup(id:string){
 const b=startBattle(catalog,[[id,...Array(12).fill('ice-bead')],Array(12).fill('cultist')],{shuffle:false})
 b.sides[0].mana=b.sides[0].maxMana=10
 b.sides[0].hand=[{uid:b.nextId++,card:id}]
 b.sides[0].deck=['ice-bead','frost-fox']
 b.sides[0].health=12
 b.sides[0].board[7]=unit('tiger',b.nextId++,{health:2})
 b.sides[1].board[2]=unit('tiger',b.nextId++,{health:5,maxHealth:7,poison:2})
 b.sides[1].board[3]=unit('tiger',b.nextId++,{health:6,maxHealth:6})
 return b
}
function play(b:Battle,c:Card){
 const cmd:Command={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:c.type==='unit'?0:undefined,target:c.aim?aims(b,0,c.aim)[0]:undefined}
 const old=structuredClone(b),r=dispatch(catalog,b,cmd)
 expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason)
 expect(b).toEqual(old);expect(dispatch(catalog,b,cmd)).toEqual(r)
 return r.state
}
describe('V0.20 star collection',()=>{
 it('adds 12 distinct cards, with contiguous unlocks and never exceeding rank caps',()=>{
  expect(v20Cards.length).toBe(12)
  expect(v20Cards.filter(c=>c.unlockAt===5).length).toBe(6)
  expect(v20Cards.filter(c=>c.unlockAt===2).length).toBe(6)
  for(const id of castIds){
   const s=ownedSets(catalog,[{id,stars:99}])[0]
   expect(s.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:s.entries.length},(_,i)=>i))
   expect(s.entries.length).toBeLessThanOrEqual(s.cap+1)
   expect(s.cap).toBe(pool[id].rank==='SSR'?18:pool[id].rank==='SR'?4:3)
  }
  expect(new Set(cards.map(c=>c.id)).size).toBe(cards.length)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(304)
 })
 it.each(v20Cards)('$name unlocks exactly on its star and works with just the owner',c=>{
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
  expect(c.rarity).toBe(star>=4?'epic':'rare')
  const b=setup(c.id),n=play(b,c)
  expect(n.sides[0].mana).toBe(10-c.mana+(c.id==='life-spring'?1:c.id==='celestial-bastion'?2:0))
 })
 it('keeps baseline demo and real stars separate from the opt-in complete demo',()=>{
  const base=availableCards(catalog,previewRoster),full=availableCards(catalog,expandedPreviewRoster)
  expect(base.length).toBe(291);expect(full.length).toBe(cards.filter(c=>c.hero).length)
  for(const c of v20Cards){expect(base.some(x=>x.id===c.id)).toBe(false);expect(full.some(x=>x.id===c.id)).toBe(true)}
  expect(expandedPreviewRoster.map(h=>h.id)).toEqual(previewRoster.map(h=>h.id))
  expect(availableCards(catalog,[{id:'ssr07',stars:4}]).some(c=>c.id==='venom-sentinel')).toBe(false)
 })
})
describe('V0.20 meaningful effects',()=>{
 it('poison cards add a capped poison count and deal more to poisoned enemies',()=>{
  let b=play(setup('venom-sentinel'),catalog['venom-sentinel'])
  expect(b.sides[0].board[0]).toMatchObject({card:'venom-sentinel',health:5})
  expect(b.sides[1].board[2]?.poison).toBe(5)
  b=play(setup('twilight-alchemy'),catalog['twilight-alchemy'])
  expect(b.sides[1].board[2]).toBeNull()
  expect(b.sides[1].board[3]?.health).toBe(4)
 })
 it('wounded cards use the correct difference and the execution can replace itself',()=>{
  let b=play(setup('brida-falcon'),catalog['brida-falcon'])
  expect(b.sides[1].board[2]?.health).toBe(2)
  expect(b.sides[0].board[0]?.canAttack).toBe(true)
  b=play(setup('sapphire-blade'),catalog['sapphire-blade'])
  expect(b.sides[1].board[2]).toBeNull()
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
 })
 it('mana supports actually heal, refund within cap and ward',()=>{
  let b=play(setup('life-spring'),catalog['life-spring'])
  expect(b.sides[0]).toMatchObject({mana:8,health:16})
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  b=play(setup('celestial-bastion'),catalog['celestial-bastion'])
  expect(b.sides[0].mana).toBe(6);expect(b.sides[0].board[0]?.ward).toBe(true)
 })
 it('SR spells provide defense, healing, frost and cards without legendary prerequisites',()=>{
  let b=play(setup('frozen-snare'),catalog['frozen-snare'])
  expect(b.sides[1].board[2]?.health).toBe(4);expect(b.sides[1].board[2]?.frozenUntil).toBeGreaterThan(0)
  b=play(setup('tide-compass'),catalog['tide-compass']);expect(b.sides[0].armor).toBe(2)
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  b=play(setup('restoration-chalice'),catalog['restoration-chalice'])
  expect(b.sides[0].board[7]?.health).toBe(6)
  b=play(setup('moon-ward'),catalog['moon-ward'])
  expect(b.sides[0].board[7]).toMatchObject({health:3,maxHealth:7,ward:true})
 })
})
