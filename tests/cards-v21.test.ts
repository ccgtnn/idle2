import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v21Cards} from '../src/modules/cards/hero-sets-v21'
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
 const cmd:Command={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:c.type==='unit'?0:undefined,target:c.aim?aims(b,0,c.aim)[0]:undefined}
 return act(b,cmd)
}
const e=(slot:0|2|3|5)=>({kind:'unit',side:1,slot} as const)
const a=(slot:0|7)=>({kind:'unit',side:0,slot} as const)
describe('V0.21 star collection',()=>{
 it('completes the second SR star and adds six contiguous SSR unlocks',()=>{
  expect(v21Cards).toHaveLength(12)
  expect(v21Cards.filter(c=>c.unlockAt===7).map(c=>c.hero)).toEqual(['ssr46'])
  expect(v21Cards.filter(c=>c.unlockAt===5)).toHaveLength(5)
  expect(v21Cards.filter(c=>c.unlockAt===2)).toHaveLength(6)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(316)
  for(const id of castIds){
   const set=ownedSets(catalog,[{id,stars:99}])[0]
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   if(pool[id].rank==='SR')expect(set.entries.filter(e=>(e.card.unlockAt??0)<=2)).toHaveLength(3)
   expect(set.entries.length).toBeLessThanOrEqual(set.cap+1)
  }
  expect(availableCards(catalog,previewRoster)).toHaveLength(291)
  expect(availableCards(catalog,expandedPreviewRoster)).toHaveLength(cards.filter(c=>c.hero).length)
 })
 it.each(v21Cards)('$name unlocks at the right star and plays without the partner',c=>{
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
  const n=play(setup(c.id),c)
  expect(n.sides[0].mana).toBe(10-c.mana)
  expect(c.rarity).toBe(star>=4?'epic':'rare')
 })
})
describe('New card effects',()=>{
 it('summons an ice elemental and freezes only the selected target; row finisher respects freeze and row',()=>{
  let b=play(setup('glacier-guardian'),catalog['glacier-guardian'])
  expect(b.sides[0].board[0]?.card).toBe('glacier-guardian')
  expect(b.sides[0].board.some(u=>u?.card==='ice-elemental')).toBe(true)
  expect(b.sides[1].board[2]?.frozenUntil).toBeGreaterThan(0)
  expect(b.sides[1].board[3]?.frozenUntil).toBe(0)
  b=setup('glacial-surge');b.sides[1].board[2]!.frozenUntil=1
  b=play(b,catalog['glacial-surge'])
  expect(b.sides[1].board[2]?.health).toBe(3)
  expect(b.sides[1].board[3]?.health).toBe(4)
  expect(b.sides[1].board[5]?.health).toBe(6)
 })
 it('phoenix death damages enemies exactly once; armor removal does not affect the other row',()=>{
  let b=play(setup('ash-phoenix'),catalog['ash-phoenix'])
  b=act(b,{kind:'end',side:0});b=act(b,{kind:'attack',side:1,slot:2,target:a(0)})
  expect(b.sides[0].board[0]).toBeNull()
  expect(b.sides[1].board[2]?.health).toBe(2)
  expect(b.sides[1].board[3]?.health).toBe(4);expect(b.sides[1].board[5]?.health).toBe(4)
  expect(b.events.filter(x=>x.type==='death'&&x.card==='ash-phoenix')).toHaveLength(1)
  b=setup('forge-discharge');for(const i of [2,3,5])b.sides[1].board[i]!.armor=4
  b=play(b,catalog['forge-discharge'])
  expect(b.sides[1].board[2]).toMatchObject({armor:0,health:6})
  expect(b.sides[1].board[3]).toMatchObject({armor:0,health:4})
  expect(b.sides[1].board[5]).toMatchObject({armor:4,health:6})
 })
 it('arms existing secrets without extra slots or repeats, then draws a card',()=>{
  let b=play(setup('grove-apparition'),catalog['grove-apparition'])
  expect(b.sides[0].secrets).toEqual(['false-trail'])
  b=setup('mirror-seal');b.sides[0].secrets=['mirror-wall']
  b=play(b,catalog['mirror-seal'])
  expect(b.sides[0].secrets).toEqual(['mirror-wall'])
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  b=setup('mirror-seal');b.sides[0].secrets=['false-trail','snare-thread','thorn-ambush']
  b=play(b,catalog['mirror-seal'])
  expect(b.sides[0].secrets).toHaveLength(3)
 })
 it('SR secret reacts to enemy deploy, reveals once and draws a card',()=>{
  let b=play(setup('dusk-trap'),catalog['dusk-trap'])
  expect(b.sides[0].secrets).toEqual(['dusk-trap'])
  b=act(b,{kind:'end',side:0})
  b.sides[1].mana=10;b.sides[1].hand=[{uid:b.nextId++,card:'cultist-guard'}]
  const hp=(catalog['cultist-guard'] as UnitCard).health,armor=(catalog['cultist-guard'] as UnitCard).armor??0
  b=act(b,{kind:'play',side:1,hand:b.sides[1].hand[0].uid,slot:0})
  expect(b.sides[0].secrets).toEqual([])
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  expect(b.sides[1].board[0]?.health).toBe(hp-Math.max(0,2-armor))
  expect(b.events.filter(x=>x.type==='secretReveal'&&x.card==='dusk-trap')).toHaveLength(1)
 })
 it('SR healing, armor break and hunt work on their own',()=>{
  let b=play(setup('healing-compress'),catalog['healing-compress'])
  expect(b.sides[0].board[7]).toMatchObject({health:5,ward:true})
  b=play(setup('honey-swarm'),catalog['honey-swarm'])
  expect(b.sides[0].health).toBe(14)
  b=play(setup('quiet-pool'),catalog['quiet-pool'])
  expect(b.sides[0].health).toBe(15);expect(b.sides[0].board[7]?.health).toBe(4)
  b=setup('copper-scout');b.sides[1].board[2]!.armor=3;b=play(b,catalog['copper-scout'])
  expect(b.sides[1].board[2]?.armor).toBe(0)
  b=setup('patrol-lynx');b.sides[1].board[2]=unit('cultist',b.nextId++,{health:1,attack:1})
  b=play(b,catalog['patrol-lynx']);b=act(b,{kind:'attack',side:0,slot:0,target:e(2)})
  expect(b.sides[1].board[2]).toBeNull();expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
 })
})
