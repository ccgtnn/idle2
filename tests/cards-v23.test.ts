import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v23Cards} from '../src/modules/cards/hero-sets-v23'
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
describe('V0.23 star collection',()=>{
 it('completes third-star supports for all SR and adds six SSR fifth-star unlocks',()=>{
  expect(v23Cards).toHaveLength(12)
  expect(v23Cards.filter(c=>c.unlockAt===5)).toHaveLength(6)
  expect(v23Cards.filter(c=>c.unlockAt===3)).toHaveLength(6)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(340)
  for(const id of castIds){
   const set=ownedSets(catalog,[{id,stars:99}])[0]
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   if(pool[id].rank==='SR')expect(set.entries.length).toBeGreaterThanOrEqual(4)
   expect(set.entries.length).toBeLessThanOrEqual(set.cap+1)
  }
  expect(availableCards(catalog,previewRoster)).toHaveLength(291)
  expect(availableCards(catalog,expandedPreviewRoster)).toHaveLength(cards.filter(c=>c.hero).length)
 })
 it.each(v23Cards)('$name unlocks only at the right star and works without a partner',c=>{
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
describe('V0.23 shared effects',()=>{
 it('crypt revives only real eligible allies, consumes grave entries and does not replay deploy',()=>{
  let b=setup('raven-crypt')
  b.sides[0].grave=['sr05','frost-fox','honey-bee','tiger']
  const deck=b.sides[0].deck.slice()
  b=play(b,catalog['raven-crypt'])
  expect(b.sides[0].board.filter(u=>u?.card==='sr05'||u?.card==='frost-fox')).toHaveLength(2)
  expect(b.sides[0].grave).toEqual(['honey-bee','tiger'])
  expect(b.sides[0].hand).toHaveLength(0)
  expect(b.sides[0].deck).toEqual(deck)
  b=setup('raven-crypt')
  for(let i=0;i<6;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
  b.sides[0].grave=['sr05','frost-fox']
  b=play(b,catalog['raven-crypt'])
  expect(b.sides[0].board.filter(Boolean)).toHaveLength(8)
  expect(b.sides[0].grave).toHaveLength(1)
 })
 it('spirit and medic revive at their respective costs without replaying deploy',()=>{
  for(const [id,eligible,tooExpensive] of [['dawn-spirit','sr05','tiger'],['field-medic','sr12','sr05']]){
   let b=setup(id);b.sides[0].grave=[eligible,tooExpensive,'medical-wisp']
   b=play(b,catalog[id])
   expect(b.sides[0].board.some(u=>u?.card===eligible)).toBe(true)
   expect(b.sides[0].grave).toEqual([tooExpensive,'medical-wisp'])
   expect(b.sides[0].hand).toHaveLength(0)
   expect(b.sides[0].armor).toBe(0)
  }
 })
 it('oak always spawns a sprout but buffs other allies only at maximum mana 10; bee ramps without refund',()=>{
  for(const maxMana of [9,10]){
   let b=setup('awakening-oak');b.sides[0].maxMana=b.sides[0].mana=maxMana
   b=play(b,catalog['awakening-oak'])
   const bonus=Number(maxMana===10)
   expect(b.sides[0].board[0]).toMatchObject({attack:3,health:5})
   expect(b.sides[0].board.find(u=>u?.card==='spring-sprout')).toMatchObject({attack:1+bonus,health:2+bonus})
   expect(b.sides[0].board[7]).toMatchObject({attack:5+bonus,health:2+bonus})
   b=setup('sun-bee');b.sides[0].maxMana=b.sides[0].mana=maxMana
   b=play(b,catalog['sun-bee'])
   expect(b.sides[0].maxMana).toBe(10);expect(b.sides[0].mana).toBe(maxMana-4)
   expect(b.sides[0].health).toBe(14)
  }
 })
 it('ram uses capped hero armor without spending it; jade seal protects only the target',()=>{
  for(const armor of [0,4,10]){
   let b=setup('steel-ram');b.sides[0].armor=armor
   b=play(b,catalog['steel-ram'])
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(5,2+Math.floor(armor/2)))
   expect(b.sides[1].board[3]?.health).toBe(6)
   expect(b.sides[0].armor).toBe(armor)
   expect(b.sides[0].board[0]?.armor).toBe(2)
  }
  let b=setup('jade-seal');b.sides[0].board[6]=unit('tiger',b.nextId++)
  b=play(b,catalog['jade-seal'])
  expect(b.sides[0].armor).toBe(3)
  expect(b.sides[0].board[6]?.ward).toBe(true)
  expect(b.sides[0].board[7]?.ward).toBeUndefined()
 })
 it('hunting horn buffs only the chosen ally row; magnet strips only the chosen enemy row',()=>{
  let b=setup('hunting-horn')
  b.sides[0].board[1]=unit('tiger',b.nextId++)
  b.sides[0].board[4]=unit('tiger',b.nextId++)
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
  expect(b.sides[0].board[1]).toMatchObject({attack:5,health:6})
  expect(b.sides[0].board[4]).toMatchObject({attack:6,health:7})
  expect(b.sides[0].board[7]).toMatchObject({attack:6,health:3,maxHealth:7})
  b=setup('polar-magnet');for(const i of [2,3,5])b.sides[1].board[i]!.armor=3
  b=play(b,catalog['polar-magnet'])
  expect(b.sides[1].board[2]).toMatchObject({armor:0,health:7})
  expect(b.sides[1].board[3]).toMatchObject({armor:0,health:5})
  expect(b.sides[1].board[5]).toMatchObject({armor:3,health:6})
 })
 it('honeycomb heals and buffs only creatures in hand; turtle freezes one target',()=>{
  let b=setup('honeycomb-frame')
  b.sides[0].hand.push({uid:b.nextId++,card:'frost-fox'},{uid:b.nextId++,card:'ice-bead'},{uid:b.nextId++,card:'tiger',healthBonus:2})
  b=play(b,catalog['honeycomb-frame'])
  expect(b.sides[0].health).toBe(14)
  expect(b.sides[0].hand.map(h=>h.healthBonus)).toEqual([1,undefined,3])
  expect(b.sides[0].board[7]?.health).toBe(2)
  b=play(setup('spring-turtle'),catalog['spring-turtle'])
  expect((catalog['spring-turtle'] as UnitCard).taunt).toBe(true)
  expect(b.sides[1].board[2]?.frozenUntil).toBeGreaterThan(0)
  expect(b.sides[1].board[3]?.frozenUntil).toBe(0)
 })
 it('veil reacts after enemy spell exactly once and does not cancel its effect',()=>{
  let b=play(setup('shadow-veil'),catalog['shadow-veil'])
  expect(b.sides[0].secrets).toEqual(['shadow-veil'])
  b=act(b,{kind:'end',side:0})
  b.sides[1].mana=b.sides[1].maxMana=8
  b.sides[1].hand=[{uid:b.nextId++,card:'cultist'},{uid:b.nextId++,card:'wild-growth'},{uid:b.nextId++,card:'wild-growth'}]
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid,slot:0})
  expect(b.sides[0].secrets).toEqual(['shadow-veil'])
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid})
  expect(b.sides[1].maxMana).toBe(9)
  expect(b.sides[1].health).toBe(22);expect(b.sides[0].secrets).toEqual([])
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  expect(b.events.filter(e=>e.type==='secretReveal')).toHaveLength(1)
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid})
  expect(b.sides[1].maxMana).toBe(10);expect(b.sides[1].health).toBe(22)
  expect(b.events.filter(e=>e.type==='secretReveal')).toHaveLength(0)
 })
})
