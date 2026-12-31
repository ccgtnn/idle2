import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v28Cards} from '../src/modules/cards/hero-sets-v28'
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
describe('V0.28 star collection',()=>{
 it('adds six archetype rewards without changing SR or R',()=>{
  expect(v28Cards).toHaveLength(12)
  expect(new Set(cards.map(c=>c.id)).size).toBe(cards.length)
  expect(v28Cards.filter(c=>c.unlockAt===6)).toHaveLength(12)
  expect(v28Cards.every(c=>c.hero&&pool[c.hero].rank==='SSR')).toBe(true)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(402)
  for(const id of castIds){
   const set=ownedSets(catalog,[{id,stars:99}])[0]
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   if(pool[id].rank==='SR')expect(set.entries).toHaveLength(5)
   if(pool[id].rank==='SSR')expect(set.entries.length).toBeGreaterThanOrEqual(6)
   if(v28Cards.some(c=>c.hero===id))expect(set.entries.length).toBeGreaterThanOrEqual(7)
   if(pool[id].rank==='R')expect(set.entries).toHaveLength(2)
   expect(set.entries.length).toBeLessThanOrEqual(set.cap+1)
  }
  expect(availableCards(catalog,previewRoster)).toHaveLength(291)
  expect(availableCards(catalog,expandedPreviewRoster)).toHaveLength(cards.filter(c=>c.hero).length)
 })
 it.each(v28Cards)('$name unlocks only at the right star and works without a partner',c=>{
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
describe('V0.28 shared effects',()=>{
 it('raven draws at deployment and revives one eligible non-token on death without replaying deploy',()=>{
  for(const full of [false,true]){
   let b=setup('crypt-raven')
   b.sides[0].grave=['kyanite-totem','ice-elemental','ssr45']
   if(full)for(let i=1;i<7;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
   b=play(b,catalog['crypt-raven'])
   expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
   expect(b.sides[0].board.some(u=>u?.card==='kyanite-totem')).toBe(false)
   b=act(b,{kind:'end',side:0})
   b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
   expect(b.sides[0].board[0]?.card).toBe('kyanite-totem')
   expect(b.sides[0].armor).toBe(0)
   expect(b.sides[0].grave).toEqual(['ice-elemental','ssr45','crypt-raven'])
   expect(b.events.filter(e=>e.type==='death'&&e.card==='crypt-raven')).toHaveLength(1)
  }
 })
 it('reliquary revives a non-token up to four mana, then heals even when the board is full',()=>{
  for(const full of [false,true]){
   let b=setup('life-reliquary')
   b.sides[0].grave=['mirror-sentinel','ice-elemental','ssr45']
   if(full)for(let i=0;i<7;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
   b=play(b,catalog['life-reliquary'])
   expect(b.sides[0].board.filter(u=>u?.card==='mirror-sentinel')).toHaveLength(full?0:1)
   expect(b.sides[0].board[7]?.health).toBe(4)
   expect(b.sides[0].hand).toEqual([])
   expect(b.sides[0].grave).toEqual(full?['mirror-sentinel','ice-elemental','ssr45']:['ice-elemental','ssr45'])
  }
 })
 it('elder root summons one sprout and only at ten maximum mana buffs other allies at end of turn',()=>{
  for(const mana of [9,10]){
   let b=setup('elder-root');b.sides[0].mana=b.sides[0].maxMana=mana
   b=play(b,catalog['elder-root'])
   expect(b.sides[0].board[1]).toMatchObject({card:'spring-sprout',attack:1})
   expect(b.sides[0].board[0]?.attack).toBe(2)
   b=act(b,{kind:'end',side:0})
   expect(b.sides[0].board[1]?.attack).toBe(mana===10?2:1)
   expect(b.sides[0].board[7]?.attack).toBe(mana===10?6:5)
   expect(b.sides[0].board[0]?.attack).toBe(2)
   expect(b.sides[1].board[2]?.attack).toBe(5)
  }
 })
 it('harvest raises only maximum mana up to ten and summons one bee only if space exists',()=>{
  for(const maximum of [4,9,10])for(const full of [false,true]){
   let b=setup('amber-harvest');b.sides[0].mana=b.sides[0].maxMana=maximum
   if(full)for(let i=0;i<7;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
   b=play(b,catalog['amber-harvest'])
   expect(b.sides[0].maxMana).toBe(Math.min(10,maximum+1))
   expect(b.sides[0].mana).toBe(maximum-3)
   expect(b.sides[0].board.filter(u=>u?.card==='honey-bee')).toHaveLength(full?0:1)
  }
 })
 it('bastion shock grants armor before checking capped damage and does not spend it',()=>{
  for(const previous of [0,3,20]){
   let b=setup('bastion-shock');b.sides[0].armor=previous
   b=play(b,catalog['bastion-shock'])
   expect(b.sides[0].armor).toBe(previous+3)
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(5,1+Math.floor((previous+3)/2)))
   expect(b.sides[1].board[3]?.health).toBe(6)
   expect(b.sides[1].health).toBe(24)
  }
 })
 it('jade bastion protects other allies and hero without doubling its own initial armor',()=>{
  let b=setup('jade-bulwark');b.sides[0].board[7]!.armor=2
  b=play(b,catalog['jade-bulwark'])
  expect(b.sides[0].board[0]?.armor).toBe(1)
  expect(b.sides[0].board[7]?.armor).toBe(3)
  expect(b.sides[0].armor).toBe(1)
  expect(b.sides[1].board[2]?.armor).toBe(0)
 })
 it('standardbearer buffs other allies only after killing a creature, no extra attack or rush to hero',()=>{
  for(const kill of [false,true]){
   let b=setup('pride-standardbearer')
   b.sides[1].board[2]!.attack=1;b.sides[1].board[2]!.health=kill?2:5
   b=play(b,catalog['pride-standardbearer'])
   expect(dispatch(catalog,b,{kind:'attack',side:0,slot:0,target:{kind:'hero',side:1}}).ok).toBe(false)
   b=act(b,{kind:'attack',side:0,slot:0,target:enemy(2)})
   expect(b.sides[0].board[7]?.attack).toBe(kill?6:5)
   expect(b.sides[0].board[0]).toMatchObject({attack:3,canAttack:false})
   expect(b.sides[1].board[3]?.attack).toBe(5)
  }
 })
 it('reef fighter heals itself and hero only after a kill, cannot overheal or get a second attack',()=>{
  for(const kill of [false,true]){
   let b=setup('reef-blademistress')
   b.sides[1].board[2]!.attack=2;b.sides[1].board[2]!.health=kill?2:5
   b=play(b,catalog['reef-blademistress'])
   b=act(b,{kind:'attack',side:0,slot:0,target:enemy(2)})
   expect(b.sides[0].board[0]).toMatchObject({health:kill?4:2,canAttack:false})
   expect(b.sides[0].health).toBe(kill?14:12)
  }
 })
 it('orchid poisons only selected enemy on deploy, then surviving defense adds poison up to cap',()=>{
  for(const lethal of [false,true]){
   let b=setup('marsh-orchid');b.sides[1].board[2]!.poison=2;b.sides[1].board[2]!.attack=lethal?5:1
   b=play(b,catalog['marsh-orchid'])
   expect(b.sides[1].board[2]?.poison).toBe(4)
   expect(b.sides[1].board[3]?.poison).toBeUndefined()
   b=act(b,{kind:'end',side:0})
   b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
   expect(b.sides[1].board[2]?.poison).toBe(lethal?4:5)
   expect(b.sides[0].board[0]===null).toBe(lethal)
  }
 })
 it('rain damages previously poisoned enemies first, never poisons dead creatures or allies',()=>{
  let b=setup('obsidian-rain')
  b.sides[1].board[2]!.poison=5;b.sides[1].board[5]!.poison=2;b.sides[1].board[5]!.health=1
  b=play(b,catalog['obsidian-rain'])
  expect(b.sides[1].board[2]).toMatchObject({health:6,poison:5})
  expect(b.sides[1].board[3]).toMatchObject({health:6,poison:1})
  expect(b.sides[1].board[5]).toBeNull()
  expect(b.sides[0].board[7]?.poison).toBeUndefined()
  expect(b.sides[1].health).toBe(24)
 })
 it('lapis idol counts itself and living allied totems only, with four-damage cap',()=>{
  for(const count of [0,1,4]){
   let b=setup('lapis-idol')
   b.sides[1].board[5]=unit('carved-idol',b.nextId++)
   for(let i=1;i<=count;i++)b.sides[0].board[i]=unit('quiet-totem',b.nextId++)
   b=play(b,catalog['lapis-idol'])
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(4,2+count))
   expect(b.sides[1].board[3]?.health).toBe(6)
  }
 })
 it('grove idol heals and buffs only allied totems including itself',()=>{
  let b=setup('grove-idol')
  b.sides[0].board[1]=unit('quiet-totem',b.nextId++)
  b.sides[1].board[5]=unit('quiet-totem',b.nextId++)
  b=play(b,catalog['grove-idol'])
  expect(b.sides[0].health).toBe(14)
  expect(b.sides[0].board[0]?.attack).toBe(3)
  expect(b.sides[0].board[1]?.attack).toBe(1)
  expect(b.sides[0].board[7]?.attack).toBe(5)
  expect(b.sides[1].board[5]?.attack).toBe(0)
 })
})
