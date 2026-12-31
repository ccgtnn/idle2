import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v24Cards} from '../src/modules/cards/hero-sets-v24'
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
describe('V0.24 star collection',()=>{
 it('completes the first six SR sets and adds six SSR fifth-star unlocks',()=>{
  expect(v24Cards).toHaveLength(12)
  expect(v24Cards.filter(c=>c.unlockAt===5)).toHaveLength(6)
  expect(v24Cards.filter(c=>c.unlockAt===4)).toHaveLength(6)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(352)
  for(const id of castIds){
   const set=ownedSets(catalog,[{id,stars:99}])[0]
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   if(pool[id].rank==='SR')expect(set.entries.length).toBeGreaterThanOrEqual(v24Cards.some(c=>c.hero===id)?5:4)
   expect(set.entries.length).toBeLessThanOrEqual(set.cap+1)
  }
  expect(availableCards(catalog,previewRoster)).toHaveLength(291)
  expect(availableCards(catalog,expandedPreviewRoster)).toHaveLength(cards.filter(c=>c.hero).length)
 })
 it.each(v24Cards)('$name unlocks only at the right star and works without a partner',c=>{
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
describe('V0.24 shared effects',()=>{
 it('vanguard tiger earns exactly one unit-only follow-up after a kill',()=>{
  let b=setup('vanguard-tiger')
  for(const i of [2,3])Object.assign(b.sides[1].board[i]!,{health:1,attack:1})
  b=play(b,catalog['vanguard-tiger'])
  b=act(b,{kind:'attack',side:0,slot:0,target:enemy(2)})
  expect(b.sides[0].board[0]).toMatchObject({attack:5,canAttack:true,heroRestricted:true,followupUsed:true})
  expect(dispatch(catalog,b,{kind:'attack',side:0,slot:0,target:{kind:'hero',side:1}}).ok).toBe(false)
  b=act(b,{kind:'attack',side:0,slot:0,target:enemy(3)})
  expect(b.sides[0].board[0]).toMatchObject({attack:5,canAttack:false})
  expect(b.sides[1].board[2]).toBeNull();expect(b.sides[1].board[3]).toBeNull()
 })
 it('duelist uses temporary attack and gains armor after a kill',()=>{
  let b=setup('coral-duelist')
  Object.assign(b.sides[1].board[2]!,{health:4,attack:1})
  b=play(b,catalog['coral-duelist'])
  b=act(b,{kind:'attack',side:0,slot:0,target:enemy(2)})
  expect(b.sides[1].board[2]).toBeNull()
  expect(b.sides[0].board[0]).toMatchObject({attack:3,tempAttack:1,armor:1})
  b=act(b,{kind:'end',side:0})
  expect(b.sides[0].board[0]).toMatchObject({attack:3,tempAttack:0,armor:1})
 })
 it('thunder totem counts living friendly totems and caps its damage',()=>{
  for(const extra of [0,1,3]){
   let b=setup('thunder-totem')
   b.sides[1].board[3]=b.sides[1].board[5]=null
   for(let i=1;i<=extra;i++)b.sides[0].board[i]=unit('ancient-totem',b.nextId++)
   b=play(b,catalog['thunder-totem'])
   b=act(b,{kind:'end',side:0})
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(3,1+extra))
   expect(b.sides[1].health).toBe(24)
  }
 })
 it('circle summons both distinct totems and buffs only friendly totems',()=>{
  let b=setup('ancestor-circle');b.sides[0].board[6]=unit('ancient-totem',b.nextId++)
  b=play(b,catalog['ancestor-circle'])
  expect(b.sides[0].board.filter(u=>u?.card==='ancient-totem')).toHaveLength(2)
  expect(b.sides[0].board.filter(u=>u?.card==='ancient-totem').every(u=>u?.health===4)).toBe(true)
  expect(b.sides[0].board.find(u=>u?.card==='healing-totem')).toMatchObject({attack:1,health:3,maxHealth:3})
  expect(b.sides[0].board[7]?.health).toBe(2)
  expect(b.sides[1].board[2]?.health).toBe(8)
 })
 it('campfire buffs both newly drawn and previously held units, not spells',()=>{
  let b=setup('rally-campfire')
  b.sides[0].hand.push({uid:b.nextId++,card:'tiger',attackBonus:2},{uid:b.nextId++,card:'ice-crack'})
  b=play(b,catalog['rally-campfire'])
  expect(b.sides[0].hand.map(h=>[h.card,h.attackBonus])).toEqual([['tiger',3],['ice-crack',undefined],['ice-bead',undefined],['frost-fox',1]])
 })
 it('conduit grants itself ward only when an enhanced unit is actually played',()=>{
  let b=setup('light-conduit')
  b.sides[0].hand.push({uid:b.nextId++,card:'frost-fox'})
  b=play(b,catalog['light-conduit'])
  expect(b.sides[0].hand[0]).toMatchObject({card:'frost-fox',healthBonus:2})
  expect(b.sides[0].board[0]?.ward).toBeUndefined()
  b.sides[0].hand.push({uid:b.nextId++,card:'frost-fox'})
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[1].uid,slot:1,target:enemy(2)})
  expect(b.sides[0].board[0]?.ward).toBeUndefined()
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:2,target:enemy(3)})
  expect(b.sides[0].board[0]?.ward).toBe(true)
  expect(b.sides[0].board[2]?.maxHealth).toBe(b.sides[0].board[1]!.maxHealth+2)
 })
 it('shield formation buffs only chosen friendly row',()=>{
  let b=setup('shield-formation');b.sides[0].board[1]=unit('tiger',b.nextId++);b.sides[0].board[4]=unit('tiger',b.nextId++)
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
  expect(b.sides[0].board[1]).toMatchObject({health:6,armor:0})
  expect(b.sides[0].board[4]).toMatchObject({health:7,maxHealth:7,armor:2})
  expect(b.sides[0].board[7]).toMatchObject({health:3,maxHealth:7,armor:2})
 })
 it('owl freezes one enemy or deals three damage if already frozen',()=>{
  for(const frozenUntil of [0,2]){
   let b=setup('snow-owl');b.sides[1].board[2]!.frozenUntil=frozenUntil
   b=play(b,catalog['snow-owl'])
   expect(b.sides[1].board[2]!.frozenUntil).toBeGreaterThan(0)
   expect(b.sides[1].board[2]?.health).toBe(frozenUntil?5:8)
   expect(b.sides[1].board[3]?.frozenUntil).toBe(0)
  }
 })
 it('navigator draws two and adds one hero armor',()=>{
  const b=play(setup('navigator-log'),catalog['navigator-log'])
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead','frost-fox']);expect(b.sides[0].armor).toBe(1)
 })
 it('marsh haze poisons only enemies with cap and draws a card',()=>{
  let b=setup('marsh-haze');b.sides[1].board[2]!.poison=5
  b=play(b,catalog['marsh-haze'])
  expect([2,3,5].map(i=>b.sides[1].board[i]?.poison)).toEqual([5,1,1])
  expect(b.sides[1].board[2]?.health).toBe(8)
  expect(b.sides[0].board[7]?.poison).toBeUndefined()
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
 })
 it('fox spirit heals allied creatures and hero, moon veil protects wounded allies only',()=>{
  let b=setup('fox-spirit');b.sides[0].board[4]=unit('tiger',b.nextId++,{health:5})
  b=play(b,catalog['fox-spirit'])
  expect(b.sides[0].board[7]?.health).toBe(4);expect(b.sides[0].board[4]?.health).toBe(6)
  expect(b.sides[0].health).toBe(13);expect(b.sides[1].board[2]?.health).toBe(8)
  b=setup('moon-veil');b.sides[0].board[4]=unit('tiger',b.nextId++)
  b=play(b,catalog['moon-veil'])
  expect(b.sides[0].board[7]?.ward).toBe(true);expect(b.sides[0].board[4]?.ward).toBeUndefined()
  expect(b.sides[1].board[2]?.ward).toBeUndefined();expect(b.sides[0].armor).toBe(3)
 })
})
