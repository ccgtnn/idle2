import {describe,it,expect} from 'vitest'
import {catalog,dispatch,startBattle,ownedSets,availableCards,validateDeck,trainingDeck,previewRoster,pairedHero,aims,type Battle,type Side,type Slot,type Target,type Unit,type Command,type Catalog,type UnitCard} from '../src/modules/cards/index'
import {v16Cards,v16Ids} from '../src/modules/cards/hero-sets-v16'
import {planFx} from '../src/modules/cards/fx/plan'
const at=(side:Side,slot:Slot):Target=>({kind:'unit',side,slot})
const hero=(side:Side):Target=>({kind:'hero',side})
const row=(side:Side,n:0|1):Target=>({kind:'row',side,row:n})
function unit(id:string,uid:number,extra:Partial<Unit>={}):Unit{
 const c=catalog[id] as UnitCard
 return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0,...extra}
}
function fixture(...ids:string[]):Battle{
 const b=startBattle(catalog,[ids,Array(20).fill('cultist')],{seed:15})
 b.sides[0].mana=30;b.sides[0].maxMana=10
 b.sides[0].hand=ids.map(card=>({uid:b.nextId++,card}))
 b.sides[0].deck=Array(15).fill('ice-bead')
 return b
}
function act(b:Battle,a:Command,c:Catalog=catalog){
 const previous=JSON.stringify(b),r=dispatch(c,b,a)
 expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason)
 expect(JSON.stringify(b)).toBe(previous)
 expect(dispatch(c,b,a)).toEqual(r)
 return r.state
}
function cast(b:Battle,id:string,slot?:Slot,target?:Target,c:Catalog=catalog){
 return act(b,{kind:'play',side:b.active,hand:b.sides[b.active].hand.find(h=>h.card===id)!.uid,slot,target},c)
}
const end=(b:Battle)=>act(b,{kind:'end',side:b.active})
describe('V0.16 collection',()=>{
 it('has eight disjoint SSR packages and 40 unique collectible cards',()=>{
  expect(v16Cards).toHaveLength(40);expect(new Set(v16Cards.map(c=>c.art)).size).toBe(40)
  for(const id of v16Ids){
   const roster=[{id,stars:4}],s=ownedSets(catalog,roster)[0]
   expect(s.entries.slice(0,5).map(e=>e.card.unlockAt)).toEqual([0,1,2,3,4])
   expect(availableCards(catalog,roster)).toHaveLength(5)
   expect(s.hero.rarity).toBe('legendary');expect(s.hero.mana).toBeGreaterThanOrEqual(6)
   expect(availableCards(catalog,[{id,stars:1}])).toHaveLength(2)
   const solo=trainingDeck(roster,id)
   expect(solo).toHaveLength(9);expect(validateDeck(catalog,roster,solo)).toBeNull()
   const pair=trainingDeck(previewRoster,id,undefined,true)
   for(const c of v16Cards.filter(c=>c.hero===id||c.hero===pairedHero(id)))expect(pair).toContain(c.id)
  }
 })
 it.each(v16Cards.map(c=>[c.id,c] as const))('plays %s without its partner, preserving deterministic state',(_id,c)=>{
  const b=fixture(c.id)
  b.sides[0].board[7]=unit('cultist',100,{health:1,maxHealth:3})
  b.sides[0].health=12
  b.sides[1].board[2]=unit('cultist-guard',101)
  const a:Command={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:c.type==='unit'?0:undefined,target:c.aim?aims(b,0,c.aim)[0]:undefined}
  const n=act(b,a)
  expect(n.sides[0].mana).toBe(30-c.mana)
  expect(planFx(catalog,{before:b,after:n,command:a}).commit).toBeGreaterThanOrEqual(0)
 })
})
describe('Wounded enemies, mechanisms, defense and row movement',()=>{
 it('armor alone is not a wound; wounded damage matches individual HP and only the selected enemy row',()=>{
  let b=fixture('hunter-knot','hunter-net','ssr08','finish-strike')
  b.sides[1].board[0]=unit('tiger',100,{armor:3})
  b.sides[1].board[1]=unit('tiger',101,{health:5})
  b.sides[1].board[4]=unit('tiger',102,{health:4})
  b.sides[0].board[4]=unit('tiger',103,{health:4})
  b=cast(b,'hunter-knot',undefined,at(1,0));expect(b.sides[1].board[0]).toMatchObject({health:6,armor:2})
  b=cast(b,'hunter-net',undefined,row(1,0))
  expect(b.sides[1].board[0]).toMatchObject({health:6,armor:1})
  expect(b.sides[1].board[1]?.health).toBe(2);expect(b.sides[1].board[4]?.health).toBe(4)
  b=cast(b,'ssr08',0)
  expect(b.sides[1].board[1]).toBeNull();expect(b.sides[1].board[4]?.health).toBe(1)
  b=end(b);expect(b.sides[1].board[4]).toBeNull()
  expect(b.sides[0].board[4]?.health).toBe(4)
 })
 it('execution destroys eligible wounded enemies through armor, but not a full-health target',()=>{
  let b=fixture('finish-strike','ssr10')
  b.sides[1].board[0]=unit('tiger',100,{health:3,armor:8})
  b.sides[1].board[1]=unit('cultist',101,{armor:5})
  b=cast(b,'finish-strike',undefined,at(1,0));expect(b.sides[1].board[0]).toBeNull()
  b=cast(b,'ssr10',0,at(1,1));expect(b.sides[1].board[1]).toMatchObject({health:2,armor:2})
 })
 it('mech buffs affect only own tribe; death reactions count each allied death once',()=>{
  let b=fixture('ssr12','gear-servant','calibration','ssr15')
  b.sides[0].board[7]=unit('cultist',90);b.sides[1].board[7]=unit('gear-servant',91)
  b=cast(b,'ssr12',0);b=cast(b,'gear-servant',3);b=cast(b,'calibration')
  expect(b.sides[0].board[1]).toMatchObject({attack:2,health:3})
  expect(b.sides[0].board[0]?.attack).toBe(4);expect(b.sides[0].board[7]?.attack).toBe(1)
  expect(b.sides[1].board[7]?.attack).toBe(2)
  b=cast(b,'ssr15',5)
  b.sides[0].board[1]!.health=1
  b.sides[0].board[2]!.health=1
  b.sides[1].board[0]=unit('tiger',110,{health:15,maxHealth:15})
  // Enemy spell hits two mechanisms simultaneously using the actual command path.
  b=end(b);b.sides[1].mana=10;b.sides[1].hand=[{uid:500,card:'breach-shot'}]
  b=cast(b,'breach-shot',undefined,row(0,0))
  expect(b.events.filter(e=>e.type==='death'&&e.side===0&&e.card==='copper-helper')).toHaveLength(2)
  expect(b.events.filter(e=>e.type==='damage'&&e.side===1&&e.amount===2)).toHaveLength(2)
 })
 it('new summons and dead listeners cannot witness the death batch, and enemy mechs do not trigger allied listeners',()=>{
  const replacement={...catalog['coil-bot'],abilities:[{on:'death',effect:{kind:'summon',card:'ssr15',count:1}}]} as UnitCard
  const c={...catalog,'coil-bot':replacement}
  let b=fixture('sapphire-verdict')
  b.sides[0].board[0]=unit('ssr15',400)
  b.sides[1].board[0]=unit('coil-bot',401,{health:1})
  b.sides[1].board[1]=unit('ssr15',402,{health:1})
  b=cast(b,'sapphire-verdict',undefined,undefined,c)
  expect(b.sides[1].board[0]?.card).toBe('ssr15')
  expect(b.events.filter(e=>e.type==='damage'&&e.side===0)).toHaveLength(0)
 })
 it('a survivor reacts only to enemy initiated combat; a destroyed defender does not counter',()=>{
  let b=fixture()
  b.sides[0].board[0]=unit('dream-guardian',100,{health:5})
  b.sides[1].board[0]=unit('tiger',101,{attack:2,health:6})
  b=end(b)
  b=act(b,{kind:'attack',side:1,slot:0,target:at(0,0)})
  expect(b.sides[0].board[0]?.health).toBe(3)
  expect(b.sides[1].board[0]?.health).toBe(1)
  expect(b.events.filter(e=>e.type==='damage'&&e.side===1)).toHaveLength(2)
  b=end(b)
  b.sides[1].board[0]=unit('cultist',102,{attack:1,health:10,maxHealth:10})
  b=act(b,{kind:'attack',side:0,slot:0,target:at(1,0)})
  expect(b.sides[1].board[0]?.health).toBe(7)
  b=end(b);b.sides[1].board[0]!.attack=10
  b=act(b,{kind:'attack',side:1,slot:0,target:at(0,0)})
  expect(b.sides[0].board[0]).toBeNull();expect(b.sides[1].board[0]?.health).toBe(4)
 })
 it('hero weapon attacks also trigger a surviving defender; Drema heals after retaliation',()=>{
  let b=fixture()
  b.sides[0].board[0]=unit('ssr31',100,{armor:0})
  b=end(b);b.sides[1].weapon={id:'test',name:'Test',attack:3,durability:2}
  b=act(b,{kind:'heroAttack',side:1,target:at(0,0)})
  expect(b.sides[0].board[0]?.health).toBe(5);expect(b.sides[1].health).toBe(19)
  expect(b.sides[1].weapon?.durability).toBe(1)
 })
 it('moves the exact instance, prefers same column, and gives moved unit its promised bonus',()=>{
  let b=fixture('tide-route','chart-sailor')
  b.sides[0].board[2]=unit('tiger',101,{health:2,armor:3,canAttack:false,frozenUntil:4,poison:2,tempAttack:1,heroRestricted:true})
  const old=b.sides[0].board[2]!
  const a:Command={kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:at(0,2)}
  let n=act(b,a)
  expect(n.sides[0].board[2]).toBeNull()
  expect(n.sides[0].board[6]).toEqual({...old,attack:old.attack+2,health:old.health+2,maxHealth:old.maxHealth+2})
  expect(n.events.filter(e=>e.type==='summon')).toHaveLength(0)
  expect(n.events.find(e=>e.type==='move')).toMatchObject({from:at(0,2),target:at(0,6)})
  expect(planFx(catalog,{before:b,after:n,command:a}).cues).toContainEqual(expect.objectContaining({at:'unit-0-6',kind:'buff'}))
  n.sides[0].board[2]=unit('cultist',103)
  n=cast(n,'chart-sailor',0,at(0,6))
  expect(n.sides[0].board[1]?.uid).toBe(old.uid)
  expect(n.events.filter(e=>e.type==='summon')).toHaveLength(1)
 })
 it('a full destination row prevents movement and conditional buffs; row buffs never affect other rows',()=>{
  let b=fixture('tide-route','wave-lane','ssr14')
  b.sides[0].board[0]=unit('cultist',100)
  for(const slot of [4,5,6,7] as const)b.sides[0].board[slot]=unit('cultist',110+slot)
  b=cast(b,'tide-route',undefined,at(0,0));expect(b.sides[0].board[0]?.attack).toBe(1)
  expect(b.events.some(e=>e.type==='move')).toBe(false)
  b=cast(b,'wave-lane',undefined,at(0,5));expect(b.sides[0].board[4]?.attack).toBe(2);expect(b.sides[0].board[0]?.attack).toBe(1)
  b=cast(b,'ssr14',1);b=end(b)
  expect(b.sides[0].board[0]?.attack).toBe(2)
  expect(b.sides[0].board[1]?.attack).toBe(4)
  expect(b.sides[0].board[4]?.attack).toBe(2)
 })
})
