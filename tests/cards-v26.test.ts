import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v26Cards} from '../src/modules/cards/hero-sets-v26'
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
describe('V0.26 star collection',()=>{
 it('completes every SSR fifth-star unlock without changing SR or R',()=>{
  expect(v26Cards).toHaveLength(14)
  expect(v26Cards.filter(c=>c.unlockAt===5)).toHaveLength(14)
  expect(v26Cards.every(c=>c.hero&&pool[c.hero].rank==='SSR')).toBe(true)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(378)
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
 it.each(v26Cards)('$name unlocks only at the right star and works without a partner',c=>{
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
describe('V0.26 shared effects',()=>{
 it('lotus spirit gains attack only for actual healing, including its own deploy',()=>{
  for(const health of [12,24]){
   let b=setup('lotus-spirit');b.sides[0].health=health
   b=play(b,catalog['lotus-spirit'])
   expect(b.sides[0].board[0]?.attack).toBe(health===12?4:3)
   expect(b.sides[0].health).toBe(Math.min(24,health+2))
  }
 })
 it('coral healer counts each restored creature, not full health or opponents',()=>{
  let b=setup('coral-healer')
  b.sides[0].board[3]=unit('tiger',b.nextId++,{health:4})
  b.sides[0].board[4]=unit('tiger',b.nextId++)
  b=play(b,catalog['coral-healer'])
  expect(b.sides[0].board[0]?.armor).toBe(2)
  expect(b.sides[0].board[7]?.health).toBe(3)
  expect(b.sides[0].board[3]?.health).toBe(5)
  expect(b.sides[1].board[2]?.health).toBe(8)
 })
 it('harp includes its own spell, caps at four and draws twice',()=>{
  for(const count of [0,2,8]){
   let b=setup('crystal-harp');b.sides[0].spellsThisTurn=count
   b=play(b,catalog['crystal-harp'])
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(4,count+1))
   expect(b.sides[0].spellsThisTurn).toBe(count+1)
   expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead','frost-fox'])
   expect(b.sides[1].board[3]?.health).toBe(6)
  }
 })
 it('conductor counts spells without counting its own unit deployment',()=>{
  for(const count of [0,2,8]){
   let b=setup('storm-conductor');b.sides[0].spellsThisTurn=count
   b=play(b,catalog['storm-conductor'])
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(5,count+2))
   expect(b.sides[0].spellsThisTurn).toBe(count)
  }
 })
 it('automaton summons one helper and armors only friendly mechs including itself',()=>{
  let b=setup('assembly-automaton')
  b.sides[0].board[6]=unit('coil-bot',b.nextId++)
  b=play(b,catalog['assembly-automaton'])
  expect(b.sides[0].board[0]?.armor).toBe(1)
  expect(b.sides[0].board[1]).toMatchObject({card:'copper-helper',armor:1})
  expect(b.sides[0].board[6]?.armor).toBe(1)
  expect(b.sides[0].board[7]?.armor).toBe(0)
  expect(b.sides[1].board[2]?.armor).toBe(0)
 })
 it('reactor reacts to allied mech death, not non-mech death, and explodes on its own death',()=>{
  let b=setup('spark-reactor');b.sides[0].board[1]=unit('copper-helper',b.nextId++)
  b=play(b,catalog['spark-reactor'])
  b=act(b,{kind:'end',side:0})
  b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:1}})
  expect(b.sides[0].board[0]).toMatchObject({attack:4,armor:1})
  b=act(b,{kind:'attack',side:1,slot:3,target:{kind:'unit',side:0,slot:7}})
  expect(b.sides[0].board[0]).toMatchObject({attack:4,armor:1})
  b=setup('spark-reactor');b.sides[1].board[3]=b.sides[1].board[5]=null
  b=play(b,catalog['spark-reactor'])
  b=act(b,{kind:'end',side:0})
  b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
  expect(b.sides[0].board[0]).toBeNull()
  expect(b.sides[1].board[2]?.health).toBe(3)
 })
 it('twilight guardian heals and gives hero armor only when surviving a real enemy attack',()=>{
  let b=play(setup('twilight-guardian'),catalog['twilight-guardian'])
  expect(b.sides[0].armor).toBe(0)
  b=act(b,{kind:'end',side:0})
  b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
  expect(b.sides[0].board[0]?.health).toBe(3)
  expect(b.sides[0].armor).toBe(1)
  b=act(b,{kind:'attack',side:1,slot:3,target:{kind:'unit',side:0,slot:0}})
  expect(b.sides[0].board[0]).toBeNull()
  expect(b.sides[0].armor).toBe(1)
 })
 it('mirror warrior counters and rebuilds armor after surviving',()=>{
  let b=play(setup('mirror-warrior'),catalog['mirror-warrior'])
  b=act(b,{kind:'end',side:0})
  b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:0}})
  expect(b.sides[0].board[0]).toMatchObject({health:2,armor:1})
  expect(b.sides[1].board[2]?.health).toBe(3)
 })
 it('map moves and armors only when destination exists, draws in both cases',()=>{
  for(const blocked of [false,true]){
   let b=setup('current-map');const uid=b.sides[0].board[7]!.uid
   if(blocked)for(let i=0;i<4;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
   b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
   expect(b.sides[0].board.find(u=>u?.uid===uid)?.armor).toBe(blocked?0:2)
   expect(b.sides[0].board[blocked?7:3]?.uid).toBe(uid)
   expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  }
 })
 it('tide vanguard summons then strengthens other creatures only in its row',()=>{
  let b=setup('tide-vanguard');b.sides[0].board[2]=unit('tiger',b.nextId++)
  b=play(b,catalog['tide-vanguard'])
  expect(b.sides[0].board[0]?.health).toBe(4)
  expect(b.sides[0].board[1]).toMatchObject({card:'wave-sprite',health:4,maxHealth:4})
  expect(b.sides[0].board[2]?.health).toBe(7)
  expect(b.sides[0].board[7]?.health).toBe(2)
 })
 it('seal lowers only selected attack and cannot make attack negative',()=>{
  let b=setup('silence-seal');b.sides[1].board[2]!.attack=2
  b=play(b,catalog['silence-seal'])
  expect(b.sides[1].board[2]?.attack).toBe(0)
  expect(b.sides[1].board[3]?.attack).toBe(5)
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
 })
 it('vortex weakens selected row before checking remaining attack, not other row',()=>{
  let b=setup('gravity-vortex');b.sides[1].board[2]!.attack=4;b.sides[1].board[5]!.attack=1
  b=play(b,catalog['gravity-vortex'])
  expect(b.sides[1].board[2]).toMatchObject({attack:2,health:5})
  expect(b.sides[1].board[3]).toMatchObject({attack:3,health:6})
  expect(b.sides[1].board[5]).toMatchObject({attack:1,health:6})
 })
 it('jade crane heals and wards selected friendly creature without stacking wards',()=>{
  for(const ward of [undefined,true] as const){
   let b=setup('jade-crane');b.sides[0].board[7]!.ward=ward
   b=play(b,catalog['jade-crane'])
   expect(b.sides[0].board[0]?.ward).toBe(true)
   expect(b.sides[0].board[7]).toMatchObject({health:5,ward:true})
   expect(b.events.filter(e=>e.type==='ward')).toHaveLength(ward?0:1)
   expect(b.sides[1].board[2]?.ward).toBeUndefined()
  }
 })
 it('pearl guardian summons exactly one warded spirit if space permits',()=>{
  for(const full of [false,true]){
   let b=setup('pearlescent-guardian')
   if(full)for(let i=1;i<7;i++)b.sides[0].board[i]=unit('tiger',b.nextId++)
   b=play(b,catalog['pearlescent-guardian'])
   expect(b.sides[0].board[0]?.ward).toBe(true)
   expect(b.sides[0].board.filter(u=>u?.card==='pearl-spirit')).toHaveLength(full?0:1)
   if(!full)expect(b.sides[0].board[1]).toMatchObject({card:'pearl-spirit',health:1,ward:true})
  }
 })
})
