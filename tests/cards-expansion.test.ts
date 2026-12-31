import {describe,expect,it} from 'vitest'
import {availableCards,cards,catalog,dispatch,aims,attackTargets,heroAttackTargets,startBattle,trainingDeck,previewRoster,validateDeck,ownedSets,archetypes,archetypeFor,pairedHero,training,type Battle,type Card,type Command,type Side,type Slot,type Target,type Unit,type UnitCard} from '../src/modules/cards/index'
import {eventText} from '../src/modules/cards/presentation'
import {planFx} from '../src/modules/cards/fx/plan'
const at=(side:Side,slot:Slot):Target=>({kind:'unit',side,slot})
const hero=(side:Side):Target=>({kind:'hero',side})
const heroIds=['ssr46','tiger','ssr09','cel','ssr23','ssr44','ssr45','ssr35','ssr48','ssr38','ssr42','ssr34','ssr26','ssr36','ssr16','ssr20','ssr30','ssr25','ssr33','ssr27','ssr07','ssr05','ssr18','ssr40','ssr06','ssr29','ssr39','ssr47','ssr01','ssr04','ssr03','ssr32','ssr24','ssr22','ssr13','ssr49','ssr08','ssr10','ssr12','ssr15','ssr31','ssr37','ssr14','ssr43','ssr17','ssr41','ssr21','ssr28','ssr19','ssr50'] as const
const newCards=cards.filter(c=>c.hero&&heroIds.some(id=>id===c.hero)&&c.hero!=='ssr46'&&c.unlockAt)
function unit(id:string,uid:number):Unit{
 const c=catalog[id];if(c.type!=='unit')throw Error(id)
 return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0}
}
function setup(...ids:string[]){
 const b=startBattle(catalog,[ids,Array(10).fill('cultist')],{seed:14})
 b.sides[0].mana=10;b.sides[0].maxMana=10
 // Exact hand fixture even when a test wants more than four cards.
 b.sides[0].hand=ids.map(card=>({uid:b.nextId++,card}));b.sides[0].deck=Array(10).fill('ice-bead')
 return b
}
function act(b:Battle,a:Command){
 const before=JSON.stringify(b),r=dispatch(catalog,b,a)
 expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason)
 expect(JSON.stringify(b)).toBe(before);return r.state
}
function cast(b:Battle,id:string,slot?:Slot,target?:Target){
 const hand=b.sides[b.active].hand.find(c=>c.card===id)!
 return act(b,{kind:'play',side:b.active,hand:hand.uid,slot,target})
}
function attack(b:Battle,slot:Slot,t:Target){return act(b,{kind:'attack',side:b.active,slot,target:t})}
function end(b:Battle){return act(b,{kind:'end',side:b.active})}
describe('V0.8 catalog and focused decks',()=>{
 it('preserves 196 first-wave additional cards and fifty independently unlocked legendary packages',()=>{
  expect(newCards.filter(c=>(c.unlockAt??0)<=4)).toHaveLength(196)
  expect(new Set(cards.map(c=>c.id)).size).toBe(cards.length)
  for(const id of heroIds){
   const set=ownedSets(catalog,[{id,stars:18}])[0],legend=set.hero
   expect(set.entries.length).toBeGreaterThanOrEqual(id==='ssr46'?7:5)
   expect(set.entries.map(e=>e.card.unlockAt)).toEqual(Array.from({length:set.entries.length},(_,i)=>i))
   expect(legend.rarity).toBe('legendary');expect(legend.mana).toBeGreaterThanOrEqual(6)
   expect(availableCards(catalog,[{id,stars:1}])).toHaveLength(2)
  }
  expect(ownedSets(catalog,previewRoster).reduce((n,s)=>n+s.unlocked,0)).toBe(291)
  for(const c of cards)expect(c.mana).toBeGreaterThanOrEqual(0)
 })
 it('makes every unlocked focused card reachable without duplicate legends or locked cards',()=>{
  for(const id of [...heroIds,undefined]){
   const a=trainingDeck(previewRoster,id)
   expect(a.length).toBe(30);expect(validateDeck(catalog,previewRoster,a)).toBeNull()
   expect(a).toEqual(trainingDeck(previewRoster,id))
   if(id)for(const c of availableCards(catalog,previewRoster).filter(c=>c.hero===id))expect(a).toContain(c.id)
  }
  const only=[{id:'ssr09',stars:1}] as const
  expect(trainingDeck(only,'ssr09')).toEqual(['coral-blade','ssr09','coral-blade'])
 })
 it.each(newCards.map(c=>[c.id,c] as const))('plays %s transactionally with a legal target',(_id,c:Card)=>{
  const b=setup(c.id)
  b.sides[0].board[7]=unit('cultist',100);b.sides[0].grave=['cultist','pride-scout']
  b.sides[1].board[2]=unit('cultist-guard',101)
  const target=c.aim?aims(b,0,c.aim)[0]:undefined
  const a:Command={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:c.type==='unit'?0:undefined,target}
  const n=act(b,a)
  const refunds:Record<string,number>={'life-spring':1,'celestial-bastion':2,'mana-vial':2,'mana-gardener':1,'well-of-light':1,'radiant-conductor':2,'mana-crystal':2,'arcane-guard':1,'ley-lines':1,'arcane-sentinel':2,'prism-automaton':2,'radiant-bloom':1,'ether-prism':1}
  expect(n.sides[0].mana).toBe(10-c.mana+Math.min(c.mana,refunds[c.id]??0))
  expect(n).toEqual(act(b,a))
  expect(planFx(catalog,{before:b,after:n,command:a}).commit).toBeGreaterThanOrEqual(0)
 })
})
describe('rebalance effects',()=>{
 it('Rayna can hunt once per turn and may not use the extra attack against the hero',()=>{
  let b=setup('tiger');b.sides[1].board[0]=unit('cultist',110);b.sides[1].board[1]=unit('cultist',111);b.sides[1].board[2]=unit('cultist',112)
  b=cast(b,'tiger',0);expect(b.sides[0].mana).toBe(4)
  expect(attackTargets(catalog,b,0,0)).not.toContainEqual(hero(1))
  b=attack(b,0,at(1,0));expect(b.sides[0].board[0]?.attack).toBe(7)
  expect(b.sides[0].board[0]?.followupUsed).toBe(true);expect(attackTargets(catalog,b,0,0)).toEqual([at(1,1),at(1,2)])
  b=attack(b,0,at(1,1));expect(b.sides[0].board[0]?.attack).toBe(7);expect(attackTargets(catalog,b,0,0)).toEqual([])
  b=end(end(b));expect(b.sides[0].board[0]?.followupUsed).toBe(false)
  b=attack(b,0,at(1,2));expect(b.sides[0].board[0]?.attack).toBe(9)
 })
 it('Estel equips an actual weapon and protects allies; armor is not health',()=>{
  let b=setup('coral-blade','tide-renewal','tide-ward');b.sides[0].health=19
  b=cast(b,'coral-blade');expect(b.sides[0].weapon).toMatchObject({id:'coral-blade',attack:2,durability:2})
  expect(heroAttackTargets(catalog,b,0)).toContainEqual(hero(1))
  b=act(b,{kind:'heroAttack',side:0,target:hero(1)});expect(b.sides[1].health).toBe(22);expect(b.sides[0].weapon?.durability).toBe(1)
  b=cast(b,'tide-renewal',undefined,hero(0));expect(b.sides[0].health).toBe(22);expect(b.sides[0].armor).toBe(1)
  b=cast(b,'tide-ward',undefined,hero(0));expect(b.sides[0].armor).toBe(5);expect(b.sides[0].health).toBe(22)
  b=end(end(b));b=act(b,{kind:'heroAttack',side:0,target:hero(1)});expect(b.sides[0].weapon).toBeNull()
 })
 it('Estel gains temporary duel attack, armor and a card after a kill',()=>{
  let b=setup('ssr09');b.sides[1].board[0]=unit('cultist-guard',120)
  b=cast(b,'ssr09',0);b=attack(b,0,at(1,0))
  expect(b.sides[1].board[0]).toBeNull();expect(b.sides[0].board[0]).toMatchObject({tempAttack:2,armor:2,health:4})
  expect(b.sides[0].hand).toHaveLength(1)
 })
 it('copies without removing an enemy hand card, copies before returning and does not leak enemy copies',()=>{
  const b=setup('cel');b.sides[1].board[4]=unit('frost-lord',130)
  const before=b.sides[1].hand.length,n=cast(b,'cel',0,at(1,4))
  expect(n.sides[0].hand.map(h=>h.card)).toContain('frost-lord')
  expect(n.sides[1].hand.length).toBe(before+1);expect(n.sides[1].board[4]).toBeNull()
  const after=end(n);expect(after.sides[0].hand).toHaveLength(2);expect(after.sides[1].hand.length).toBe(before+2)
  expect(eventText(catalog,n,after,{type:'copy',side:1,card:'ssr44'})).toBe('Орден копирует карту')
  const capped=setup('stolen-scroll');for(let i=0;i<12;i++)capped.sides[0].hand.push({uid:capped.nextId++,card:'ice-bead'})
  const full=cast(capped,'stolen-scroll');expect(full.events.some(e=>e.type==='copy')).toBe(false)
 })
 it('Flora creates no more than eight units, respects mana cap and buffs at ten',()=>{
  let b=setup('ssr23');b.sides[0].maxMana=9
  for(const i of [1,2,3,4,5,6] as const)b.sides[0].board[i]=unit('cultist',140+i)
  b=cast(b,'ssr23',0);expect(b.sides[0].maxMana).toBe(10)
  expect(b.sides[0].board.filter(Boolean)).toHaveLength(8)
  expect(b.sides[0].board[7]?.card).toBe('spring-sprout')
  b=end(b);expect(b.sides[0].board[7]).toMatchObject({attack:2,health:3,maxHealth:3})
  expect(b.sides[0].board[0]).toMatchObject({attack:4,health:6})
 })
 it('fire spells trigger fire units, unrelated spells do not; the legend damage is enemy-only',()=>{
  let b=setup('ssr44','fire-spark','ice-bead')
  b.sides[0].board[7]=unit('flame-elemental',150);b.sides[1].board[0]=unit('cultist-guard',151);b.sides[1].board[1]=unit('cultist',152)
  b=cast(b,'ssr44',0);expect(b.sides[1].board[1]).toBeNull();expect(b.sides[1].board[0]?.health).toBe(3);expect(b.sides[0].board[7]?.health).toBe(3)
  b=cast(b,'ice-bead',undefined,at(1,0));expect(b.sides[0].board[7]?.attack).toBe(3);expect(b.sides[1].health).toBe(24)
  b=cast(b,'fire-spark',undefined,at(1,0));expect(b.sides[1].board[0]).toBeNull();expect(b.sides[0].board[7]?.attack).toBe(4);expect(b.sides[1].health).toBe(23)
 })
 it('Onyx revives real cards without replaying deploy, and excludes tokens',()=>{
  let b=setup('ssr45');b.sides[0].grave=['spring-sprout','ravenling','ssr23','shadow-raven','cultist']
  b=cast(b,'ssr45',0);expect(b.sides[0].board.filter(Boolean)).toHaveLength(3)
  expect(b.sides[0].board.some(u=>u?.card==='spring-sprout'||u?.card==='ravenling')).toBe(false)
  b=end(b);expect(b.sides[0].board.filter(Boolean).length).toBeLessThanOrEqual(4)
  expect(b.sides[0].grave).toContain('spring-sprout')
 })
 it('simultaneous death triggers are processed once after slots clear',()=>{
  let b=setup('fire-wave')
  b.sides[1].board[0]=unit('grave-keeper',160);b.sides[1].board[1]=unit('shadow-raven',161)
  const hand=b.sides[1].hand.length
  b=cast(b,'fire-wave',undefined,{kind:'row',side:1,row:0})
  expect(b.sides[1].board[0]?.card).toBe('ravenling');expect(b.sides[1].board[1]).toBeNull()
  expect(b.sides[1].hand.length).toBe(hand+1)
  expect(b.events.filter(e=>e.type==='death')).toHaveLength(2)
 })
 it('validates ally targets and untargeted cards before touching state',()=>{
  const b=setup('predator-leap','life-seed')
  b.sides[0].board[0]=unit('pride-scout',170);b.sides[1].board[0]=unit('cultist',171)
  expect(aims(b,0,'allyUnit')).toEqual([at(0,0)])
  for(const a of [
   {kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:at(1,0)},
   {kind:'play',side:0,hand:b.sides[0].hand[1].uid,target:at(0,0)},
   {kind:'play',side:0,hand:b.sides[0].hand[1].uid,slot:2}
  ] as Command[]){const r=dispatch(catalog,b,a);expect(r.ok).toBe(false);expect(r.state).toBe(b)}
 })
})

describe('V0.6 paired archetypes',()=>{
 it('Sol freezes both enemy rows without direct damage; its own end trigger punishes frozen enemies',()=>{
  let b=setup('ssr35')
  b.sides[1].board[0]=unit('cultist-guard',201);b.sides[1].board[7]=unit('tiger',202)
  b.sides[0].board[7]=unit('cultist',203)
  b=cast(b,'ssr35',0)
  expect(b.events.filter(e=>e.type==='damage')).toHaveLength(0)
  expect(b.sides[1].board[0]?.frozenUntil).toBe(1);expect(b.sides[1].board[7]?.frozenUntil).toBe(1)
  expect(b.sides[0].board[7]?.frozenUntil).toBe(0)
  b=end(b);expect(b.sides[1].board[0]).toMatchObject({health:3,armor:0})
  expect(b.sides[1].board[7]?.health).toBe(4);expect(b.sides[0].board[7]?.health).toBe(2)
  expect(attackTargets(catalog,b,1,7)).toEqual([])
  b=end(b);expect(b.sides[1].board[7]?.frozenUntil).toBe(0)
  b=end(b);expect(b.sides[1].board[7]?.health).toBe(4)
 })
 it('polar current freezes only the chosen row and deep shatter scales per target',()=>{
  let b=setup('polar-current','deep-shatter')
  b.sides[1].board[0]=unit('tiger',201);b.sides[1].board[4]=unit('tiger',202)
  b=cast(b,'polar-current',undefined,{kind:'row',side:1,row:0})
  expect(b.sides[1].board[0]?.frozenUntil).toBe(1);expect(b.sides[1].board[4]?.frozenUntil).toBe(0)
  b=cast(b,'deep-shatter');expect(b.sides[1].board[0]?.health).toBe(2);expect(b.sides[1].board[4]?.health).toBe(5)
 })
 it('Tessa removes enemy armor before dealing damage, and only reacts to a fire spell',()=>{
  let b=setup('ssr48','ice-bead','fire-spark')
  b.sides[0].board[7]=unit('cultist-guard',201);b.sides[1].board[0]=unit('cultist-guard',202)
  b.sides[1].board[0]!.armor=6;b.sides[1].board[7]=unit('tiger',203)
  b.sides[1].armor=4
  b=cast(b,'ssr48',0)
  expect(b.events.find(e=>e.type==='armorLoss')).toMatchObject({amount:6,target:at(1,0)})
  expect(b.sides[1].board[0]).toMatchObject({health:2,armor:0})
  expect(b.sides[0].board[7]?.armor).toBe(1);expect(b.sides[1].armor).toBe(4)
  b=cast(b,'ice-bead',undefined,at(1,7));expect(b.sides[1].board[7]?.health).toBe(4)
  b=cast(b,'fire-spark',undefined,at(1,0));expect(b.sides[1].board[0]).toBeNull();expect(b.sides[1].board[7]?.health).toBe(2)
 })
 it('Fibi marks distinct enemy hand copies; original cards do not trigger copy listeners, copies do',()=>{
  let b=setup('ssr38','ice-bead','cultist')
  b.sides[0].board[7]=unit('stolen-echo',201)
  b.sides[1].hand=[{uid:300,card:'cultist'},{uid:301,card:'magma-hammer'}]
  b.sides[1].board[0]=unit('tiger',202)
  b=cast(b,'ssr38',0)
  expect(b.sides[1].hand).toEqual([{uid:300,card:'cultist'},{uid:301,card:'magma-hammer'}])
  const copies=b.sides[0].hand.filter(h=>h.copied)
  expect(copies.map(h=>h.card).sort()).toEqual(['cultist','magma-hammer'])
  b=cast(b,'cultist',1);expect(b.sides[0].board[0]?.attack).toBe(4)
  b=act(b,{kind:'play',side:0,hand:copies.find(h=>h.card==='cultist')!.uid,slot:2})
  expect(b.sides[0].board[0]).toMatchObject({attack:5,health:6})
  expect(b.sides[0].board[7]).toMatchObject({attack:3,health:4})
  expect(b.events.filter(e=>e.type==='draw')).toHaveLength(1)
  b=end(end(b));b=act(b,{kind:'play',side:0,hand:copies.find(h=>h.card==='magma-hammer')!.uid})
  expect(b.sides[0].weapon?.id).toBe('magma-hammer');expect(b.sides[0].board[0]?.attack).toBe(6)
 })
 it('copies from a deck without removing cards, respects capacity, and copy listeners do not trigger themselves on entry',()=>{
  let b=setup('pilfer-dust');b.sides[1].deck=['stolen-echo'];b.sides[0].board[7]=unit('ssr38',201)
  b=cast(b,'pilfer-dust');expect(b.sides[1].deck).toEqual(['stolen-echo'])
  const copy=b.sides[0].hand.find(h=>h.copied)!
  b=act(b,{kind:'play',side:0,hand:copy.uid,slot:1})
  expect(b.sides[0].board[1]).toMatchObject({attack:2,health:3})
  expect(b.sides[0].board[7]?.attack).toBe(5)
  let full=setup('mirror-pocket');full.sides[0].hand.push(...Array.from({length:9},()=>({uid:full.nextId++,card:'cultist'})))
  full=cast(full,'mirror-pocket')
  expect(full.sides[0].hand).toHaveLength(10);expect(full.events.filter(e=>e.type==='copy')).toHaveLength(1)
 })
})


describe('V0.7 cultists, secrets and singleton',()=>{
 it('counts actual cultist deaths on the correct side, including simultaneous deaths and tokens',()=>{
  let b=setup('fire-wave')
  b.sides[1].board[0]=unit('echo-warden',201);b.sides[1].board[0]!.health=2
  b.sides[1].board[1]=unit('cultist-echo',202);b.sides[1].board[2]=unit('ravenling',203)
  b=cast(b,'fire-wave',undefined,{kind:'row',side:1,row:0})
  expect(b.sides[1].cultistsFallen).toBe(2);expect(b.sides[0].cultistsFallen).toBe(0)
  expect(b.sides[1].board[0]?.card).toBe('cultist-echo')
  expect(b.events.filter(e=>e.type==='death')).toHaveLength(3)
 })
 it('Veyra builds a board alone and scales only from allied cultists, with a cap',()=>{
  let b=setup('ssr42','forsaken-chorus');b.sides[1].cultistsFallen=9
  b=cast(b,'ssr42',0);expect(b.sides[0].board.slice(1,3).map(u=>u?.card)).toEqual(['cultist-echo','cultist-echo'])
  b=end(b);expect(b.sides[1].health).toBe(24)
  b.sides[1].board[4]=unit('tiger',310);b=attack(b,4,at(0,1))
  expect(b.sides[0].cultistsFallen).toBe(1)
  b=end(b);b=end(b);expect(b.sides[1].health).toBe(23)
  b=end(b);b.sides[0].cultistsFallen=20;b.sides[1].board[7]=unit('tiger',311)
  b=cast(b,'forsaken-chorus');expect(b.sides[1].board[7]?.health).toBe(2);expect(b.sides[1].health).toBe(23)
  b=end(b);expect(b.sides[1].health).toBe(19)
 })
 it('rejects duplicate and excess armed secrets without changing the input',()=>{
  let b=setup('snare-thread','snare-thread','thorn-ambush','false-trail','false-trail')
  b=cast(b,'snare-thread');expect(b.sides[0].secrets).toEqual(['snare-thread'])
  const a={kind:'play',side:0,hand:b.sides[0].hand[0].uid} as const
  const r=dispatch(catalog,b,a);expect(r.ok).toBe(false);expect(r.state).toBe(b)
  b=cast(b,'thorn-ambush');b=cast(b,'false-trail')
  expect(b.sides[0].secrets).toHaveLength(3)
  const a2={kind:'play',side:0,hand:b.sides[0].hand.find(h=>h.card==='false-trail')!.uid} as const
  expect(dispatch(catalog,b,a2).state).toBe(b)
 })
 it('a lethal secret interrupts a unit attack before the hero is hit and only triggers once',()=>{
  let b=setup('snare-thread');b=cast(b,'snare-thread');b=end(b);b.sides[0].health=24
  b.sides[1].board[0]=unit('cultist',401);b.sides[1].board[1]=unit('tiger',402)
  const a={kind:'attack',side:1,slot:0,target:hero(0)} as const
  const n=act(b,a);expect(n.sides[0].health).toBe(24);expect(n.sides[1].board[0]).toBeNull()
  expect(n.sides[0].secrets).toEqual([]);expect(n.sides[1].cultistsFallen).toBe(1)
  expect(n.events.filter(e=>e.type==='secretReveal')).toHaveLength(1)
  const plan=planFx(catalog,{before:b,after:n,command:a})
  expect(plan.route).toBeUndefined()
  expect(plan.cues.find(c=>c.kind==='secretReveal')).toMatchObject({card:'snare-thread',name:'Скрытая петля'})
  b=attack(n,1,hero(0));expect(b.sides[0].health).toBe(19)
  expect(b.events.some(e=>e.type==='secretReveal')).toBe(false)
 })
 it('does not stop a surviving attacker or fire on an attack against a creature',()=>{
  let b=setup('snare-thread');b=cast(b,'snare-thread');b=end(b);b.sides[0].health=24
  b.sides[0].board[0]=unit('cultist',401);b.sides[1].board[0]=unit('tiger',402);b.sides[1].board[1]=unit('tiger',403)
  b=attack(b,0,at(0,0));expect(b.sides[0].secrets).toEqual(['snare-thread'])
  b=attack(b,1,hero(0));expect(b.sides[1].board[1]?.health).toBe(3);expect(b.sides[0].health).toBe(19)
 })
 it('Mokka arms distinct secrets deterministically, buffs on a true reveal and hides enemy arming',()=>{
  let b=setup('ssr34','snare-thread','thorn-ambush');b=cast(b,'ssr34',0)
  expect(new Set(b.sides[0].secrets).size).toBe(2)
  expect(b.sides[0].board[0]?.attack).toBe(4)
  b.sides[0].secrets=['thorn-ambush'];b=end(b)
  b.sides[1].hand=[{uid:500,card:'cultist'}];b=cast(b,'cultist',0)
  expect(b.sides[1].board[0]).toBeNull();expect(b.sides[0].board[0]).toMatchObject({attack:5,health:6})
  b.sides[1].mana=4;b.sides[1].hand=[{uid:501,card:'snare-thread'}]
  const a={kind:'play',side:1,hand:501} as const,n=act(b,a)
  expect(n.sides[1].secrets).toEqual(['snare-thread'])
  for(const e of n.events)expect(eventText(catalog,b,n,e)).not.toContain('Скрытая петля')
  const p=planFx(catalog,{before:b,after:n,command:a})
  expect(p.cues.find(c=>c.kind==='secretArmed')).not.toHaveProperty('card')
 })
 it('false trail reacts to a spell only when space is available',()=>{
  let b=setup('false-trail');b=cast(b,'false-trail')
  for(let i=0;i<8;i++)b.sides[0].board[i]=unit('tiger',500+i)
  b=end(b);b.sides[1].mana=10;b.sides[1].hand=[{uid:601,card:'echo-rite'},{uid:602,card:'echo-rite'}]
  b=cast(b,'echo-rite');expect(b.sides[0].secrets).toEqual(['false-trail'])
  b.sides[0].board[7]=null;b=cast(b,'echo-rite')
  expect(b.sides[0].secrets).toEqual([]);expect(b.sides[0].board[7]?.card).toBe('forest-decoy')
  expect(b.sides[0].board.filter(Boolean)).toHaveLength(8)
 })
 it('Taira checks the original deck even after duplicate draws or newly generated copies',()=>{
  let b=setup('ssr26','golden-tonic','vital-guard','sanctuary')
  expect(b.sides[0].uniqueDeck).toBe(true)
  b.sides[0].health=10;b=cast(b,'ssr26',0)
  expect(b.sides[0]).toMatchObject({health:22,armor:4,uniqueDeck:true})
  b=cast(b,'vital-guard',1);expect(b.sides[0].board[1]?.armor).toBe(2)
  const hand=b.sides[0].hand.length;b=cast(b,'golden-tonic');expect(b.sides[0].hand.length).toBe(hand)
  let d=setup('ssr26','golden-tonic','golden-tonic');d.sides[0].health=10;d.sides[0].deck=['ice-bead']
  d=cast(d,'ssr26',0);expect(d.sides[0]).toMatchObject({health:14,armor:0,uniqueDeck:false})
 })
 it('prepares deterministic singleton decks without inventing missing cards',()=>{
  const t=trainingDeck(previewRoster,'ssr26');expect(t).toHaveLength(30);expect(new Set(t).size).toBe(30)
  expect(t).toContain('ssr26');expect(validateDeck(catalog,previewRoster,t)).toBeNull()
  const little=trainingDeck([{id:'ssr26',stars:4}],'ssr26');expect(little).toHaveLength(5);expect(new Set(little).size).toBe(5)
  const normal=trainingDeck(previewRoster,'ssr26',false);expect(new Set(normal).size).toBeLessThan(normal.length)
 })
})


describe('V0.8 paired packages and shared mechanics',()=>{
 it('defines exactly 25 disjoint pairs and focuses both only when requested',()=>{
  expect(archetypes).toHaveLength(25)
  expect(new Set(archetypes.flatMap(a=>a.heroes))).toEqual(new Set(heroIds))
  for(const id of heroIds){
   const mate=pairedHero(id)!
   expect(pairedHero(mate)).toBe(id);expect(archetypeFor(id)).toBe(archetypeFor(mate))
   const d=trainingDeck(previewRoster,id,undefined,true)
   expect(d).toHaveLength(30);expect(validateDeck(catalog,previewRoster,d)).toBeNull()
   const entries=availableCards(catalog,previewRoster).filter(c=>c.hero===id||c.hero===mate)
   for(const c of entries)expect(d).toContain(c.id)
   expect(d.slice(0,4)).toEqual(trainingDeck(previewRoster,id).slice(0,4))
  }
  const solo=[{id:'ssr20',stars:1}] as const
  expect(trainingDeck(solo,'ssr20',undefined,true)).toEqual(trainingDeck(solo,'ssr20'))
  const d=trainingDeck(previewRoster,'ssr20',undefined,true);expect(new Set(d).size).toBe(d.length)
  expect(training(previewRoster,'ssr20',undefined,'acolytes',true).sides[0].uniqueDeck).toBe(true)
  expect(cards.filter(c=>c.hero).length).toBeGreaterThanOrEqual(292)
 })
 it.each(['ssr36','ssr16','ssr20','ssr30','ssr25','ssr33','ssr27'])('legend %s is independently playable',id=>{
  const b=setup(id)
  b.sides[0].board[7]=unit('cultist',701);b.sides[0].grave=['cultist','pride-scout']
  b.sides[1].board[2]=unit('cultist-guard',702)
  const a={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:0} as const
  const n=act(b,a);expect(n.sides[0].board[0]?.card).toBe(id);expect(n.sides[0].mana).toBe(10-catalog[id].mana)
  expect(n).toEqual(act(b,a))
 })
 it('Juna scales from fallen allied cultists only and caps both group and target damage',()=>{
  let b=setup('ssr36','oath-ash');b.sides[0].cultistsFallen=20;b.sides[1].cultistsFallen=100
  b.sides[1].board[0]=unit('tiger',701);b.sides[1].board[7]=unit('tiger',702)
  b=cast(b,'ssr36',0)
  expect(b.sides[0].board.slice(1,3).map(u=>u?.card)).toEqual(['cultist-echo','cultist-echo'])
  expect(b.sides[1].board[0]?.health).toBe(2);expect(b.sides[1].board[7]?.health).toBe(2)
  b=cast(b,'oath-ash',undefined,at(1,7))
  expect(b.events.find(e=>e.type==='damage')).toMatchObject({amount:6,target:at(1,7)})
  expect(b.sides[1].board[7]).toBeNull();expect(b.sides[1].health).toBe(24)
 })
 it('six distinct secrets share one cap; a fourth different secret is rejected atomically',()=>{
  let b=setup('snare-thread','thorn-ambush','mirror-wall','broken-reflection')
  b=cast(b,'snare-thread');b=cast(b,'thorn-ambush');b=cast(b,'mirror-wall')
  const a={kind:'play',side:0,hand:b.sides[0].hand[0].uid} as const
  const r=dispatch(catalog,b,a);expect(r.ok).toBe(false);expect(r.state).toBe(b)
  expect(b.sides[0].secrets).toEqual(['snare-thread','thorn-ambush','mirror-wall'])
 })
 it('mirror wall grants armor before the attacking creature hits, and consumes just once',()=>{
  let b=setup('mirror-wall');b=cast(b,'mirror-wall');b=end(b);b.sides[0].health=24
  b.sides[1].board[0]=unit('tiger',701);b.sides[1].board[1]=unit('cultist',702)
  b=attack(b,0,hero(0));expect(b.sides[0]).toMatchObject({health:22,armor:0,secrets:[]})
  const armor=b.events.findIndex(e=>e.type==='armor'),damage=b.events.findIndex(e=>e.type==='damage'&&e.target?.kind==='hero')
  expect(armor).toBeGreaterThan(-1);expect(damage).toBeGreaterThan(armor)
  b=attack(b,1,hero(0));expect(b.sides[0].health).toBe(21)
 })
 it('Viola sets her own secrets, then a shared secret draws and removes an enemy without counting a bounce as death',()=>{
  let b=setup('ssr16','broken-reflection')
  b=cast(b,'ssr16',0);expect(b.sides[0].secrets).toHaveLength(2)
  expect(b.sides[0].secrets.every(id=>['mirror-wall','broken-reflection','illusion-hall'].includes(id))).toBe(true)
  b.sides[0].secrets=['broken-reflection','thorn-ambush'];b=end(b)
  b.sides[1].board[7]=unit('cultist-echo',721);b.sides[1].mana=4;b.sides[1].hand=[{uid:720,card:'cultist'}]
  const hand=b.sides[0].hand.length
  b=cast(b,'cultist',0)
  expect(b.sides[1].board[0]).toBeNull()
  expect(b.sides[1].hand.map(h=>h.card)).toContain('cultist')
  expect(b.sides[1].board[7]).toBeNull()
  expect(b.sides[1].cultistsFallen).toBe(1) // only the existing echo killed by Viola
  expect(b.sides[0].secrets).toEqual(['thorn-ambush'])
  expect(b.sides[0].hand.length).toBe(hand+1)
 })
 it('illusion hall triggers on enemy spell, not an enemy unit or secret',()=>{
  let b=setup('illusion-hall');b=cast(b,'illusion-hall');b=end(b)
  b.sides[1].mana=8;b.sides[1].hand=[{uid:731,card:'cultist'},{uid:732,card:'snare-thread'},{uid:733,card:'echo-rite'}]
  b=cast(b,'cultist',0);b=cast(b,'snare-thread')
  expect(b.sides[0].secrets).toEqual(['illusion-hall'])
  b=cast(b,'echo-rite');expect(b.sides[0].secrets).toEqual([])
  expect(b.sides[0].board.filter(Boolean).map(u=>u?.card)).toEqual(['mirror-wraith','mirror-wraith'])
 })
 it('Zora clears only enemy units with a singleton original deck and still draws with duplicates',()=>{
  for(const unique of [true,false]){
   let b=setup('ssr20',...(unique?['ice-bead']:['ice-bead','ice-bead']))
   b.sides[0].board[7]=unit('cultist',740);b.sides[1].board[0]=unit('cultist',741)
   const n=cast(b,'ssr20',0)
   expect(n.sides[0].hand.length).toBe(b.sides[0].hand.length+1)
   expect(n.sides[0].board[7]?.health).toBe(2)
   expect(n.sides[1].board[0]?.health).toBe(unique?undefined:2)
   expect(n.sides[1].health).toBe(24)
  }
 })
 it('Renata resurrects only real cards within the mana limit without deploy, and heals allies only',()=>{
  let b=setup('ssr30')
  b.sides[0].grave=['cultist-echo','ssr45','ward-assistant','archive-sentinel','echo-warden']
  b.sides[0].board[7]=unit('tiger',750);b.sides[0].board[7]!.health=1
  b.sides[0].health=10;b.sides[1].board[7]=unit('tiger',751);b.sides[1].board[7]!.health=1
  b=cast(b,'ssr30',0)
  expect(b.sides[0].board.filter(Boolean)).toHaveLength(4);expect(b.sides[0].health).toBe(13)
  expect(b.sides[0].grave).toContain('cultist-echo');expect(b.sides[0].grave).toContain('ssr45')
  const revived=b.sides[0].board.filter(u=>u&&['ward-assistant','archive-sentinel','echo-warden'].includes(u.card))
  expect(revived).toHaveLength(2);for(const u of revived)expect(u?.health).toBe((catalog[u!.card] as UnitCard).health)
  b=end(b);expect(b.sides[0].board[7]?.health).toBe(2);expect(b.sides[1].board[7]?.health).toBe(1);expect(b.sides[0].health).toBe(13)
 })
 it('Beata gives nature spells a late-game bonus without buffing herself or reacting to another school',()=>{
  let b=setup('ssr25','honey-harvest','ice-bead','golden-nectar')
  b.sides[0].maxMana=8;b.sides[1].board[0]=unit('tiger',760)
  b=cast(b,'ssr25',0);expect(b.sides[0].maxMana).toBe(9)
  expect(b.sides[0].board.slice(1,3).map(u=>u?.card)).toEqual(['honey-bee','honey-bee'])
  b=cast(b,'honey-harvest');expect(b.sides[0].maxMana).toBe(10)
  expect(b.sides[0].board[1]?.attack).toBe(3)
  b=cast(b,'ice-bead',undefined,at(1,0));expect(b.sides[0].board[1]?.attack).toBe(3)
  b=cast(b,'golden-nectar',undefined,at(0,1))
  expect(b.sides[0].board[1]?.attack).toBe(5);expect(b.sides[0].board[2]?.attack).toBe(4);expect(b.sides[0].board[0]?.attack).toBe(4)
 })
 it('Greta reads current hero armor, caps damage, never spends it and never hits the enemy hero',()=>{
  let b=setup('ssr33');b.sides[1].board[0]=unit('tiger',770)
  b=cast(b,'ssr33',0);expect(b.sides[0].armor).toBe(5)
  b=end(b);expect(b.sides[1].board[0]?.health).toBe(2);expect(b.sides[0].armor).toBe(5)
  b=end(b);b.sides[0].armor=0;b=end(b);expect(b.sides[1].board[0]?.health).toBe(2)
  let t=setup('shield-wave');t.sides[0].armor=10;t.sides[1].board[0]=unit('tiger',771)
  t=cast(t,'shield-wave',undefined,at(1,0))
  expect(t.sides[1].board[0]).toBeNull();expect(t.sides[0].armor).toBe(10);expect(t.sides[1].health).toBe(24)
 })
 it('Iva supports allied armor and creates her own armor resource',()=>{
  let b=setup('ssr27','jade-ward')
  b.sides[0].board[7]=unit('cultist',780);b.sides[1].board[7]=unit('cultist',781)
  b=cast(b,'ssr27',0);expect(b.sides[0].board[0]?.armor).toBe(2);expect(b.sides[0].board[7]?.armor).toBe(2)
  expect(b.sides[1].board[7]?.armor).toBe(0);expect(b.sides[0].armor).toBe(3)
  b=cast(b,'jade-ward',undefined,hero(0));expect(b.sides[0].armor).toBe(5)
  b=end(b);expect(b.sides[0].armor).toBe(7)
 })
})
