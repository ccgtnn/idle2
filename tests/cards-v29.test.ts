import {describe,expect,it} from 'vitest'
import {castIds,pool} from '../src/core/cast'
import {v29Cards} from '../src/modules/cards/hero-sets-v29'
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
describe('V0.29 star collection',()=>{
 it('adds six archetype rewards without changing SR or R',()=>{
  expect(v29Cards).toHaveLength(12)
  expect(new Set(cards.map(c=>c.id)).size).toBe(cards.length)
  expect(v29Cards.filter(c=>c.unlockAt===6)).toHaveLength(12)
  expect(v29Cards.every(c=>c.hero&&pool[c.hero].rank==='SSR')).toBe(true)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(414)
  for(const id of castIds){
   const set=ownedSets(catalog,[{id,stars:99}])[0]
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   if(pool[id].rank==='SR')expect(set.entries).toHaveLength(5)
   if(pool[id].rank==='SSR')expect(set.entries.length).toBeGreaterThanOrEqual(6)
   if(v29Cards.some(c=>c.hero===id))expect(set.entries.length).toBeGreaterThanOrEqual(7)
   if(pool[id].rank==='R')expect(set.entries).toHaveLength(2)
   expect(set.entries.length).toBeLessThanOrEqual(set.cap+1)
  }
  expect(availableCards(catalog,previewRoster)).toHaveLength(291)
  expect(availableCards(catalog,expandedPreviewRoster)).toHaveLength(cards.filter(c=>c.hero).length)
 })
 it.each(v29Cards)('$name unlocks only at the right star and works without a partner',c=>{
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
describe('V0.29 shared effects',()=>{
 it('armorer buffs only unit cards in hand, adds a random +1/+1 after killing a creature',()=>{
  let b=setup('field-armorer')
  b.sides[0].hand.push({uid:b.nextId++,card:'cultist'},{uid:b.nextId++,card:'ice-bead'},{uid:b.nextId++,card:'coral-blade'})
  b.sides[1].board[2]!.health=2;b.sides[1].board[2]!.attack=1
  b=play(b,catalog['field-armorer'])
  expect(b.sides[0].hand[0]).toMatchObject({card:'cultist',attackBonus:1})
  expect(b.sides[0].hand.slice(1).every(h=>!h.attackBonus&&!h.healthBonus)).toBe(true)
  b=act(act(b,{kind:'end',side:0}),{kind:'end',side:1})
  b=act(b,{kind:'attack',side:0,slot:0,target:enemy(2)})
  expect(b.sides[0].hand.find(h=>h.card==='cultist')).toMatchObject({attackBonus:2,healthBonus:1})
  expect(catalog.cultist).toMatchObject({attack:1,health:2})
 })
 it('mentor draws only after an empowered unit is played, not deployment or normal units',()=>{
  let b=setup('astral-mentor')
  b.sides[0].hand.push({uid:b.nextId++,card:'cultist'})
  b=play(b,catalog['astral-mentor'])
  expect(b.sides[0].hand).toHaveLength(1)
  expect(b.sides[0].hand[0]).toMatchObject({attackBonus:1,healthBonus:1})
  b.sides[0].hand.push({uid:b.nextId++,card:'cultist'})
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[1].uid,slot:1})
  expect(b.sides[0].hand).toHaveLength(1)
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:2})
  expect(b.sides[0].board[2]).toMatchObject({attack:2,health:3})
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
 })
 it('union sigil kills the selected ally through armor and ward, buffs survivors only',()=>{
  let b=setup('union-sigil')
  b.sides[0].board[7]!.ward=true;b.sides[0].board[7]!.armor=5
  b.sides[0].board[1]=unit('cultist',b.nextId++)
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:0,slot:7}})
  expect(b.sides[0].board[7]).toBeNull()
  expect(b.sides[0].board[1]).toMatchObject({attack:2,health:3,maxHealth:3})
  expect(b.sides[0].armor).toBe(2)
  expect(b.sides[1].board[2]?.health).toBe(8)
  expect(b.events.filter(e=>e.type==='sacrifice')).toHaveLength(1)
  expect(b.events.filter(e=>e.type==='death'&&e.card==='tiger')).toHaveLength(1)
 })
 it('fox idol summons its own fodder; sacrifice but not ordinary death triggers damage',()=>{
  let b=setup('foxfire-idol')
  b.sides[1].board[3]=b.sides[1].board[5]=null
  b=play(b,catalog['foxfire-idol'])
  expect(b.sides[0].board[1]).toMatchObject({card:'fox-wisp',health:2})
  b.sides[0].hand.push({uid:b.nextId++,card:'ritual-knot'})
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:0,slot:1}})
  expect(b.sides[0].board[1]).toBeNull()
  expect(b.sides[1].board[2]?.health).toBe(6)
  b=act(b,{kind:'end',side:0})
  b=act(b,{kind:'attack',side:1,slot:2,target:{kind:'unit',side:0,slot:7}})
  expect(b.sides[0].board[7]).toBeNull()
  expect(b.sides[1].board[2]?.health).toBe(1)
  expect(b.events.some(e=>e.type==='sacrifice')).toBe(false)
 })
 it('crossbow sentry has a base hit without weapon and capped weapon scaling without spending durability',()=>{
  for(const attack of [0,3,10]){
   let b=setup('crossbow-sentry')
   if(attack)b.sides[0].weapon={id:'vesta-bow',name:'Лук',attack,durability:2}
   b=play(b,catalog['crossbow-sentry'])
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(5,1+attack))
   expect(b.sides[1].board[3]?.health).toBe(6)
   expect(b.sides[0].weapon?.durability).toBe(attack?2:undefined)
  }
 })
 it('tempering always grants armor, increases only the equipped instance if present',()=>{
  for(const equipped of [false,true]){
   let b=setup('steel-tempering')
   if(equipped)b.sides[0].weapon={id:'ruta-hammer',name:'Молот',attack:3,durability:1}
   b=play(b,catalog['steel-tempering'])
   expect(b.sides[0].armor).toBe(3)
   if(equipped)expect(b.sides[0].weapon).toMatchObject({attack:4,durability:2})
   else expect(b.sides[0].weapon).toBeNull()
   expect(catalog['ruta-hammer']).toMatchObject({attack:3,durability:3})
  }
 })
 it('winged commander counts self and actually summoned scout, caps damage and respects full board',()=>{
  for(const others of [0,1,7]){
   let b=setup('winged-commander');b.sides[0].board.fill(null)
   for(let i=1;i<=others;i++)b.sides[0].board[i]=unit('cultist',b.nextId++)
   b=play(b,catalog['winged-commander'])
   expect(b.sides[0].board.filter(u=>u?.card==='wind-scout')).toHaveLength(others===7?0:1)
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(4,others+1+(others===7?0:1)))
  }
 })
 it('silver pollen wards distinct eligible allies and summon fits only in free slots',()=>{
  for(const full of [false,true]){
   let b=setup('silver-pollen')
   b.sides[0].board[7]!.ward=true
   if(full)for(let i=0;i<7;i++)b.sides[0].board[i]=unit('cultist',b.nextId++)
   b=play(b,catalog['silver-pollen'])
   expect(b.sides[0].board.filter(u=>u?.card==='grove-spirit')).toHaveLength(full?0:1)
   expect(b.sides[0].board.filter(u=>u?.ward)).toHaveLength(full?3:2)
   expect(b.events.filter(e=>e.type==='ward')).toHaveLength(full?2:1)
   expect(b.sides[1].board[2]?.ward).toBeUndefined()
  }
 })
 it('lotus heals first then wards only still-wounded allies, not opponents or hero',()=>{
  let b=setup('lotus-dawn')
  b.sides[0].board[1]=unit('tiger',b.nextId++,{health:5})
  b.sides[0].board[2]=unit('tiger',b.nextId++,{health:2,ward:true})
  b=play(b,catalog['lotus-dawn'])
  expect(b.sides[0].board[7]).toMatchObject({health:4,ward:true})
  expect(b.sides[0].board[1]).toMatchObject({health:6})
  expect(b.sides[0].board[1]?.ward).toBeUndefined()
  expect(b.sides[0].board[2]).toMatchObject({health:4,ward:true})
  expect(b.events.filter(e=>e.type==='ward')).toHaveLength(1)
  expect(b.sides[0].health).toBe(12)
  expect(b.sides[1].board[2]?.health).toBe(8)
 })
 it('rescue dolphin heals living allies only upon a combat kill and no extra attack is granted',()=>{
  for(const kill of [false,true]){
   let b=setup('rescue-dolphin')
   b.sides[1].board[2]!.attack=2;b.sides[1].board[2]!.health=kill?2:5
   b=play(b,catalog['rescue-dolphin'])
   b=act(b,{kind:'attack',side:0,slot:0,target:enemy(2)})
   expect(b.sides[0].board[0]).toMatchObject({health:kill?4:2,canAttack:false})
   expect(b.sides[0].board[7]?.health).toBe(kill?4:2)
   expect(b.sides[0].health).toBe(12)
  }
 })
 it('tuning fork draws on deploy and grants armor after spells, not units, weapons or secrets',()=>{
  let b=play(setup('tide-tuning-fork'),catalog['tide-tuning-fork'])
  expect(b.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  b.sides[0].hand.push({uid:b.nextId++,card:'cultist'},{uid:b.nextId++,card:'coral-blade'},{uid:b.nextId++,card:'snare-thread'})
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[1].uid,slot:1})
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[1].uid})
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[1].uid})
  expect(b.sides[0].armor).toBe(0)
  b=act(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:enemy(2)})
  expect(b.sides[0].armor).toBe(1)
  expect(b.sides[0].spellsThisTurn).toBe(1)
 })
 it('tempest jellyfish counts actual previously played spells, caps at three and affects only selected row',()=>{
  for(const count of [0,1,8]){
   let b=setup('tempest-jellyfish');b.sides[0].spellsThisTurn=count
   b=play(b,catalog['tempest-jellyfish'])
   expect(b.sides[1].board[2]?.health).toBe(8-Math.min(3,1+count))
   expect(b.sides[1].board[3]?.health).toBe(6-Math.min(3,1+count))
   expect(b.sides[1].board[5]?.health).toBe(6)
   expect(b.sides[0].spellsThisTurn).toBe(count)
  }
 })
})
