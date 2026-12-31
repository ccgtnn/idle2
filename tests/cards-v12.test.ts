import {expect,it,describe} from 'vitest'
import {catalog,dispatch,startBattle,availableCards,attackTargets,handView,type Battle,type Command,type Side,type Slot,type Target,type Unit} from '../src/modules/cards/index'
import {planFx} from '../src/modules/cards/fx/plan'
const at=(side:Side,slot:Slot):Target=>({kind:'unit',side,slot})
const hero=(side:Side):Target=>({kind:'hero',side})
function unit(id:string,uid:number,extras:Partial<Unit>={}):Unit{
 const c=catalog[id];if(c.type!=='unit')throw Error(id)
 return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0,...extras}
}
function setup(...ids:string[]){
 const b=startBattle(catalog,[Array(12).fill('ice-bead'),Array(12).fill('cultist')],{seed:42})
 b.sides[0].mana=b.sides[0].maxMana=10
 b.sides[0].hand=ids.map(card=>({uid:b.nextId++,card}));return b
}
function act(b:Battle,a:Command){
 const before=structuredClone(b),r=dispatch(catalog,b,a)
 expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason)
 expect(b).toEqual(before);expect(dispatch(catalog,b,a)).toEqual(r);return r.state
}
function cast(b:Battle,id:string,slot?:Slot,target?:Target){
 return act(b,{kind:'play',side:b.active,hand:b.sides[b.active].hand.find(h=>h.card===id)!.uid,slot,target})
}
const end=(b:Battle)=>act(b,{kind:'end',side:b.active})
const attack=(b:Battle,side:Side,slot:Slot,target:Target)=>act(b,{kind:'attack',side,slot,target})
describe('V0.12 independent SSRs',()=>{
 it.each(['ssr07','ssr05','ssr18','ssr40','ssr06','ssr29','ssr39','ssr47'])('%s unlocks one card per star and plays from an empty allied board',id=>{
  for(let stars=1;stars<=4;stars++)expect(availableCards(catalog,[{id,stars}] as Parameters<typeof availableCards>[1])).toHaveLength(stars+1)
  const b=setup(id),n=cast(b,id,0)
  expect(n.sides[0].board[0]?.card).toBe(id)
  expect(n.sides[0].mana).toBe(10-catalog[id].mana)
 })
})
describe('Poison',()=>{
 it('caps at five, ticks only on its own side at turn end, loses one stack and respects armor',()=>{
  let b=setup('venom-drop','venom-drop','venom-dart')
  b.sides[1].board[0]=unit('tiger',100,{health:10,maxHealth:10,armor:6})
  b=cast(b,'venom-drop',undefined,at(1,0));b=cast(b,'venom-drop',undefined,at(1,0))
  const before=b,cmd={kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:at(1,0)} as const
  b=act(b,cmd);expect(b.sides[1].board[0]).toMatchObject({health:10,armor:4,poison:5})
  expect(planFx(catalog,{before,after:b,command:cmd}).cues.some(c=>c.kind==='poison')).toBe(true)
  b=end(b);expect(b.sides[1].board[0]).toMatchObject({health:10,armor:4,poison:5})
  b=end(b);expect(b.sides[1].board[0]).toMatchObject({health:9,armor:0,poison:4})
  expect(b.events.filter(e=>e.type==='poisonTick')).toHaveLength(1)
  expect(b.sides[1].health).toBe(24)
 })
 it('poison triggers only on living enemy units, and rupture deals increased damage',()=>{
  let b=setup('venom-viper','venom-rupture')
  b.sides[1].board[0]=unit('tiger',100,{attack:1,health:8,maxHealth:8})
  b=cast(b,'venom-viper',0);b=attack(b,0,0,at(1,0))
  expect(b.sides[1].board[0]).toMatchObject({health:6,poison:2})
  b=cast(b,'venom-rupture',undefined,at(1,0));expect(b.sides[1].board[0]?.health).toBe(1)
  b=end(end(b));expect(b.sides[1].board[0]).toBeNull()
 })
 it('does not poison heroes and resolves simultaneous poison deaths once',()=>{
  let b=setup('venom-drop')
  b.sides[1].board[0]=unit('shadow-raven',110,{health:1,poison:1})
  b.sides[1].board[1]=unit('grave-keeper',111,{health:1,poison:1})
  expect(dispatch(catalog,b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:hero(1)}).ok).toBe(false)
  b=end(end(b))
  expect(b.events.filter(e=>e.type==='poisonTick')).toHaveLength(2)
  expect(b.events.filter(e=>e.type==='death')).toHaveLength(2)
  expect(b.sides[1].board[0]?.card).toBe('ravenling')
  expect(b.sides[1].board[0]?.poison).toBeUndefined()
 })
})
describe('Totems',()=>{
 it('Dara creates and buffs only totems, and zero attack units cannot attack',()=>{
  let b=setup('ssr18','quiet-totem')
  b.sides[0].board[7]=unit('cultist',100)
  b=cast(b,'quiet-totem',6);b=end(end(b))
  expect(attackTargets(catalog,b,0,6)).toEqual([])
  b=cast(b,'ssr18',0)
  expect(b.sides[0].board[1]).toMatchObject({card:'ancient-totem',attack:2,health:4,maxHealth:4})
  expect(b.sides[0].board[6]).toMatchObject({attack:2,health:3})
  expect(b.sides[0].board[7]).toMatchObject({attack:1,health:2})
 })
 it('uses regular board limit and caps damage at six',()=>{
  let b=setup('ssr18','earth-echo')
  for(const s of [1,2,3,4,5,6] as const)b.sides[0].board[s]=unit('quiet-totem',100+s)
  b.sides[1].board[0]=unit('tiger',120,{health:12,maxHealth:12})
  b=cast(b,'ssr18',0);expect(b.sides[0].board.filter(Boolean)).toHaveLength(8)
  b=end(end(b));b=cast(b,'earth-echo',undefined,at(1,0));expect(b.sides[1].board[0]?.health).toBe(6)
 })
})
describe('Hand bonuses',()=>{
 it('buffs one actual unit instance, not spells or the shared card; deploy retains the bonuses',()=>{
  let b=setup('war-banner','cultist','cultist','ice-bead')
  b=cast(b,'war-banner')
  const enhanced=b.sides[0].hand.filter(h=>h.attackBonus)
  expect(enhanced).toHaveLength(1);expect(enhanced[0].card).toBe('cultist')
  expect(handView(catalog,enhanced[0])).toMatchObject({attack:2,health:3})
  expect(catalog.cultist).toMatchObject({attack:1,health:2})
  b=act(b,{kind:'play',side:0,hand:enhanced[0].uid,slot:0})
  expect(b.sides[0].board[0]).toMatchObject({attack:2,health:3,maxHealth:3})
  expect(b.sides[0].hand.find(h=>h.card==='cultist')?.attackBonus).toBeUndefined()
 })
 it('hands without units do not gain stats and Lucetta listens only to subsequent enhanced units',()=>{
  let b=setup('war-banner');b=cast(b,'war-banner');expect(b.events.some(e=>e.type==='handBuff')).toBe(false)
  b=setup('ssr29','cultist','ice-bead');b.sides[0].health=10
  b=cast(b,'ssr29',0)
  expect(b.sides[0].health).toBe(10);expect(b.sides[0].hand.find(h=>h.card==='cultist')).toMatchObject({attackBonus:1,healthBonus:2})
  b=cast(b,'cultist',1);expect(b.sides[0].health).toBe(12);expect(b.sides[0].board[1]).toMatchObject({attack:2,health:4})
  b=end(end(b));b.sides[0].hand.push({uid:b.nextId++,card:'cultist'})
  b=cast(b,'cultist',2);expect(b.sides[0].health).toBe(12)
 })
})
describe('Sacrifice',()=>{
 it('Kitsuna sacrifices its own summon, witness buffs and hero damage occur once',()=>{
  let b=setup('ssr47','spirit-flame')
  b=cast(b,'ssr47',0)
  expect(b.sides[0].board[0]).toMatchObject({card:'ssr47',attack:5,health:7})
  expect(b.sides[0].board.filter(Boolean)).toHaveLength(2)
  expect(b.sides[1].health).toBe(22)
  expect(b.events.filter(e=>e.type==='sacrifice')).toHaveLength(1)
  b=cast(b,'spirit-flame',undefined,at(0,2))
  expect(b.sides[0].board[0]).toMatchObject({attack:6,health:8});expect(b.sides[1].health).toBe(20)
 })
 it('kills armored allies, invokes death effects, never accepts enemy or empty targets',()=>{
  let b=setup('ritual-knot')
  b.sides[0].health=10;b.sides[0].board[0]=unit('bound-acolyte',100,{armor:9})
  b.sides[0].board[1]=unit('foxfire-priestess',101)
  b.sides[1].board[0]=unit('cultist',102)
  for(const t of [at(1,0),at(0,7)])expect(dispatch(catalog,b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:t}).ok).toBe(false)
  b=cast(b,'ritual-knot',undefined,at(0,0));expect(b.sides[0].grave).toContain('bound-acolyte')
  expect(b.sides[0].board[0]?.card).toBe('bound-spirit');expect(b.sides[0].board[1]?.attack).toBe(5)
  expect(b.sides[0].health).toBe(12);expect(b.events.filter(e=>e.type==='draw')).toHaveLength(3)
  b=end(b);b.sides[1].board[0]=unit('tiger',103)
  b=attack(b,1,0,at(0,0));expect(b.sides[0].board[1]?.attack).toBe(5);expect(b.events.some(e=>e.type==='sacrifice')).toBe(false)
 })
 it('Lota triggers her own board removal and damage, spawns at end without requiring a paired legend',()=>{
  let b=setup('ssr39');b.sides[1].board[0]=unit('cultist',100)
  b=cast(b,'ssr39',0)
  expect(b.sides[1].board[0]).toBeNull()
  expect(b.sides[0].board.filter(Boolean)).toHaveLength(2)
  b=end(b);expect(b.sides[0].board.filter(Boolean)).toHaveLength(3)
 })
})

describe('Cross-archetype interactions',()=>{
 it('bouncing a poisoned and enhanced enemy creates a clean new hand instance',()=>{
  let b=setup('mirror-gate')
  b.sides[1].board[0]=unit('cultist',100,{health:5,maxHealth:5,attack:5,armor:2,poison:4})
  b=cast(b,'mirror-gate',undefined,at(1,0))
  expect(b.sides[1].board[0]).toBeNull()
  const h=b.sides[1].hand.at(-1)!
  expect(h).toMatchObject({card:'cultist'})
  expect(h.attackBonus).toBeUndefined();expect(h.healthBonus).toBeUndefined()
  expect(handView(catalog,h)).toMatchObject({attack:1,health:2})
 })
 it('revived creatures do not inherit poison, armor or hand upgrades of a dead instance',()=>{
  let b=setup('ritual-knot','dark-revival')
  b.sides[0].board[0]=unit('cultist',100,{attack:5,health:5,maxHealth:5,armor:9,poison:3})
  b=cast(b,'ritual-knot',undefined,at(0,0))
  b=cast(b,'dark-revival')
  expect(b.sides[0].board[0]).toMatchObject({card:'cultist',attack:1,health:2,maxHealth:2,armor:0})
  expect(b.sides[0].board[0]?.poison).toBeUndefined()
 })
 it('Numa heals with its summoned totems and deals damage only to units',()=>{
  let b=setup('ssr40')
  b.sides[0].health=10;b.sides[1].board[7]=unit('tiger',100)
  b=cast(b,'ssr40',0)
  expect(b.sides[0].board[1]).toMatchObject({card:'healing-totem',attack:2,health:4})
  b=end(b);expect(b.sides[0].health).toBe(12);expect(b.sides[1].board[7]?.health).toBe(4)
  expect(b.sides[1].health).toBe(24)
 })
})
