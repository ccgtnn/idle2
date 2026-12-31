import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v30Cards} from '../src/modules/cards/hero-sets-v30'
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
describe('V0.30 star collection',()=>{
 it('adds seven archetype rewards without changing SR or R',()=>{
  expect(v30Cards).toHaveLength(14)
  expect(new Set(cards.map(c=>c.id)).size).toBe(cards.length)
  expect(v30Cards.filter(c=>c.unlockAt===6)).toHaveLength(14)
  expect(v30Cards.every(c=>c.hero&&pool[c.hero].rank==='SSR')).toBe(true)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(428)
  for(const id of castIds){
   const set=ownedSets(catalog,[{id,stars:99}])[0]
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   if(pool[id].rank==='SR')expect(set.entries).toHaveLength(5)
   if(pool[id].rank==='SSR')expect(set.entries.length).toBeGreaterThanOrEqual(7)
   if(v30Cards.some(c=>c.hero===id))expect(set.entries.length).toBeGreaterThanOrEqual(7)
   if(pool[id].rank==='R')expect(set.entries).toHaveLength(2)
   expect(set.entries.length).toBeLessThanOrEqual(set.cap+1)
  }
  expect(availableCards(catalog,previewRoster)).toHaveLength(291)
  expect(availableCards(catalog,expandedPreviewRoster)).toHaveLength(cards.filter(c=>c.hero).length)
 })
 it.each(v30Cards)('$name unlocks only at the right star and works without a partner',c=>{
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
  expect(play(setup(c.id),c).sides[0].mana).toBe(10-c.mana+(['radiant-bloom','ether-prism'].includes(c.id)?1:0))
  expect(c.rarity).toBe(star>=4?'epic':'rare')
 })
})
describe('V0.30 shared effects',()=>{
 it('lynx hunts only wounded enemies, has a usable rush body even without prey',()=>{
  for(const hurt of [false,true]){
   let b=setup('tracking-lynx');if(hurt)b.sides[1].board[3]!.health=5
   b=play(b,catalog['tracking-lynx'])
   expect(b.sides[0].board[0]).toMatchObject({canAttack:true,heroRestricted:true})
   expect(b.sides[1].board[2]?.health).toBe(8)
   expect(b.sides[1].board[3]?.health).toBe(hurt?3:6)
   expect(b.sides[1].board[5]?.health).toBe(6)
   expect(b.sides[1].health).toBe(24)
  }
 })
 it('crossbow executes wounded targets at threshold through armor and ward, not healthy targets',()=>{
  for(const [health,maxHealth,armor,ward,expected] of [[4,5,4,true,null],[4,4,0,false,2],[5,7,0,false,3],[3,3,0,true,3]] as const){
   let b=setup('sapphire-crossbow')
   b.sides[1].board[2]=unit('tiger',b.nextId++,{health,maxHealth,armor,ward:ward?true:undefined})
   b=play(b,catalog['sapphire-crossbow'])
   expect(b.sides[1].board[2]?.health??null).toBe(expected)
   expect(b.sides[1].board[3]?.health).toBe(6)
  }
 })
 it('repair spider buffs only friendly mechanisms and fits the token in remaining space',()=>{
  for(const full of [false,true]){
   let b=setup('repair-spider');b.sides[0].board[1]=unit('spark-drone',b.nextId++)
   b.sides[1].board[2]=unit('spark-drone',b.nextId++)
   if(full)for(let i=2;i<7;i++)b.sides[0].board[i]=unit('cultist',b.nextId++)
   b=play(b,catalog['repair-spider'])
   expect(b.sides[0].board[0]).toMatchObject({health:3,maxHealth:3})
   expect(b.sides[0].board[1]).toMatchObject({health:2,maxHealth:2})
   expect(b.sides[0].board[7]?.health).toBe(2)
   expect(b.sides[1].board[2]?.health).toBe(1)
   const token=b.sides[0].board.find(u=>u?.card==='copper-helper')
   if(full)expect(token).toBeUndefined();else expect(token).toMatchObject({health:3,maxHealth:3})
  }
 })
 it('turret reacts to friendly mech death, not enemy mech or non-mech death',()=>{
  let b=setup('spark-turret')
  b.sides[1].board[3]=b.sides[1].board[5]=null
  b.sides[0].board[1]=unit('copper-helper',b.nextId++)
  b.sides[1].board[2]!.attack=3
  b=play(b,catalog['spark-turret'])
  expect(b.sides[1].board[2]?.health).toBe(7)
  b=act(b,{kind:'end',side:0})
  b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:1}})
  expect(b.sides[0].board[1]).toBeNull()
  expect(b.sides[1].board[2]?.health).toBe(5)
  b=act(b,{kind:'end',side:1})
  b.sides[1].board[3]=unit('copper-helper',b.nextId++,{health:1,canAttack:true})
  b.sides[0].hand.push({uid:b.nextId++,card:'ice-bead'})
  // Use a mage power to kill the enemy mech. The turret must not fire.
  b=act(b,{kind:'heroPower',side:0,target:enemy(3)})
  expect(b.sides[1].board[3]).toBeNull()
  expect(b.sides[1].board[2]?.health).toBe(5)
  b.sides[0].board[1]=unit('cultist',b.nextId++)
  b=act(b,{kind:'end',side:0})
  b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:1}})
  expect(b.sides[0].board[1]).toBeNull()
  expect(b.sides[1].board[2]?.health).toBe(4)
 })
 it('dreamcatcher draws only after surviving enemy combat, including weapon attacks',()=>{
  for(const hit of [2,4]){
   let b=play(setup('dreamcatcher'),catalog['dreamcatcher'])
   b=act(b,{kind:'end',side:0});b.sides[1].board[2]!.attack=hit
   b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
   expect(b.sides[0].hand.map(h=>h.card)).toEqual(hit===2?['ice-bead']:[])
   expect(b.sides[0].board[0]?.health??null).toBe(hit===2?2:null)
  }
  let b=act(play(setup('dreamcatcher'),catalog['dreamcatcher']),{kind:'end',side:0})
  b.sides[1].weapon={id:'coral-blade',name:'Клинок',attack:1,durability:2}
  b=act(b,{kind:'heroAttack',side:1,target:{kind:'unit',side:0,slot:0}})
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
 })
 it('mirror watch retaliates and protects other allies only if it survives',()=>{
  for(const hit of [1,3]){
   let b=play(setup('mirror-watch'),catalog['mirror-watch'])
   b=act(b,{kind:'end',side:0});b.sides[1].board[2]!.attack=hit
   b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
   expect(b.sides[0].board[7]?.armor).toBe(hit===1?1:0)
   expect(b.sides[1].board[2]?.health).toBe(hit===1?5:6)
   expect(b.sides[0].board[0]?.armor??null).toBe(hit===1?0:null)
   expect(b.sides[0].armor).toBe(0)
  }
 })
 it('guiding star buffs moved and destination allies; blocked row draws without buffing',()=>{
  for(const full of [false,true]){
   let b=setup('guiding-star');b.sides[0].board[4]=unit('cultist',b.nextId++)
   if(full){b.sides[0].board[0]=unit('cultist',b.nextId++);b.sides[0].board[1]=unit('cultist',b.nextId++);b.sides[0].board[2]=unit('cultist',b.nextId++);b.sides[0].board[3]=unit('cultist',b.nextId++)}
   else b.sides[0].board[0]=unit('cultist',b.nextId++)
   const uid=b.sides[0].board[7]!.uid
   b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
   expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
   expect(b.sides[0].board[0]).toMatchObject({attack:full?1:2,health:full?2:3})
   expect(b.sides[0].board[4]).toMatchObject({attack:1,health:2})
   expect(b.sides[0].board[full?7:3]).toMatchObject({uid,health:full?2:3})
   expect(b.events.filter(e=>e.type==='move')).toHaveLength(full?0:1)
  }
 })
 it('reef captain relocates target to new row and does not protect old row',()=>{
  let b=setup('reef-captain')
  b.sides[0].board[1]=unit('cultist',b.nextId++)
  b.sides[0].board[4]=unit('cultist',b.nextId++)
  const uid=b.sides[0].board[1]!.uid
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:0,target:{kind:'unit',side:0,slot:1}})
  expect(b.sides[0].board[1]).toBeNull()
  expect(b.sides[0].board[5]).toMatchObject({uid,health:3,armor:1})
  expect(b.sides[0].board[4]).toMatchObject({health:3,armor:1})
  expect(b.sides[0].board[7]).toMatchObject({health:3,armor:1})
  expect(b.sides[0].board[0]).toMatchObject({health:4,armor:0})
 })
 it('pendulum weakens on deploy, then hits an eligible foe on end of own turn',()=>{
  let b=setup('balance-pendulum')
  b.sides[1].board[2]!.attack=3;b.sides[1].board[3]!.attack=5;b.sides[1].board[5]!.attack=4
  b=play(b,catalog['balance-pendulum'])
  expect(b.sides[1].board[2]).toMatchObject({attack:2,health:8})
  b=act(b,{kind:'end',side:0})
  expect(b.sides[1].board[2]).toMatchObject({attack:2,health:7})
  expect(b.sides[1].board[3]).toMatchObject({attack:4,health:6})
  b=act(b,{kind:'end',side:1})
  expect(b.sides[1].board[2]?.health).toBe(7)
 })
 it('astral prism weakens both rows before payoff, no negative attack or hero damage',()=>{
  let b=setup('astral-prism')
  b.sides[1].board[2]!.attack=4;b.sides[1].board[3]!.attack=5;b.sides[1].board[5]!.attack=0
  b=play(b,catalog['astral-prism'])
  expect(b.sides[1].board[2]).toMatchObject({attack:3,health:8})
  expect(b.sides[1].board[3]).toMatchObject({attack:4,health:6})
  expect(b.sides[1].board[5]).toMatchObject({attack:0,health:4})
  expect(b.sides[1].health).toBe(24)
 })
 it('jade stag heals then grants a ward only to a not-yet-warded ally',()=>{
  let b=setup('jade-stag');b.sides[0].board[1]=unit('cultist',b.nextId++,{ward:true,health:1})
  b=play(b,catalog['jade-stag'])
  expect(b.sides[0].board[0]?.ward).toBe(true)
  expect(b.sides[0].board[7]).toMatchObject({health:3,ward:true})
  expect(b.sides[0].board[1]).toMatchObject({health:2,ward:true})
  expect(b.sides[0].health).toBe(12)
  expect(b.events.filter(e=>e.type==='ward')).toHaveLength(1)
 })
 it('tide shell protects another ally, does not stack wards and grants armor even at full capacity',()=>{
  for(const full of [false,true]){
   let b=setup('tide-shell')
   if(full)for(let i=0;i<7;i++)b.sides[0].board[i]=unit('cultist',b.nextId++,{ward:true})
   b=play(b,catalog['tide-shell'])
   expect(b.sides[0].board[7]?.ward).toBe(true)
   const spirit=b.sides[0].board.find(u=>u?.card==='pearl-spirit')
   if(full)expect(spirit).toBeUndefined();else expect(spirit).toMatchObject({health:1,ward:true})
   expect(b.sides[0].armor).toBe(2)
   expect(b.events.filter(e=>e.type==='ward')).toHaveLength(1)
  }
 })
 it('radiant bloom restores only after paying cost, even when summons are blocked',()=>{
  for(const full of [false,true]){
   let b=setup('radiant-bloom');b.sides[0].maxMana=b.sides[0].mana=4
   if(full)for(let i=0;i<7;i++)b.sides[0].board[i]=unit('cultist',b.nextId++)
   b=play(b,catalog['radiant-bloom'])
   expect(b.sides[0].mana).toBe(1);expect(b.sides[0].maxMana).toBe(4)
   expect(b.sides[0].board.filter(u=>u?.card==='light-wisp')).toHaveLength(full?0:2)
   expect(b.events.filter(e=>e.type==='restoreMana')).toHaveLength(1)
  }
 })
 it('ether keeper cannot borrow its refund to pay cost; restores one and draws after play',()=>{
  let b=setup('ether-prism');b.sides[0].maxMana=4;b.sides[0].mana=3
  const cmd={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:0} as const
  expect(dispatch(catalog,b,cmd).ok).toBe(false)
  b.sides[0].mana=4;b=act(b,cmd)
  expect(b.sides[0].mana).toBe(1);expect(b.sides[0].maxMana).toBe(4)
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
 })
})
