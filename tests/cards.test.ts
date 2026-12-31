import {describe,it,expect} from 'vitest'
import {trainingOpponentSteps} from "../src/modules/cards/scenario"
import {eventText,gestureDirection} from "../src/modules/cards/presentation"
import {arenas,arenaMeta} from "../src/modules/cards/arena"
import {catalog,ownedSets,availableCards,rarityFor,starCap,validateDeck,startBattle,dispatch,attackTargets,training,trainingOpponent,previewRoster,type Battle,type Command,type Slot,type Target,type Unit} from '../src/modules/cards/index'
const unit=(card:string,uid=50):Unit=>{
 const c=catalog[card];if(c.type!=='unit')throw Error(card)
 return {card,uid,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0}
}
const target=(side:0|1,slot:Slot):Target=>({kind:'unit',side,slot})
function setup(id='ssr46'){
 const b=startBattle(catalog,[[id,'ice-bead','frost-fox','white-night','ice-crack'],['cultist','cultist','cultist','cultist','cultist']])
 b.sides[0].hand.push({uid:b.nextId++,card:"ice-crack"});b.sides[0].mana=10;b.sides[0].maxMana=10
 return b
}
function act(b:Battle,a:Command){
 const r=dispatch(catalog,b,a);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);return r.state
}
function play(b:Battle,id:string,slot?:Slot,t?:Target){
 return act(b,{kind:'play',side:b.active,hand:b.sides[b.active].hand.find(h=>h.card===id)!.uid,slot,target:t})
}
describe('card collection',()=>{
 it('uses hero IDs, rarity and stars without modifying the roster',()=>{
  const roster=[{id:'ssr46',stars:1},{id:'ssr46',stars:5},{id:'ssr23',stars:1}] as const
  const snapshot=JSON.stringify(roster);const sets=ownedSets(catalog,roster)
  expect(sets[0].entries.length).toBeGreaterThanOrEqual(7);expect(sets[0].unlocked).toBe(6);expect(sets[0].cap).toBe(18);expect(sets[1].unlocked).toBe(2)
  expect(availableCards(catalog,roster).map(c=>c.id)).not.toContain('frost-lord')
  expect(availableCards(catalog,[{id:'ssr46',stars:18}]).length).toBeGreaterThanOrEqual(7)
  expect(JSON.stringify(roster)).toBe(snapshot)
  expect(rarityFor('ssr46')).toBe('legendary');expect(rarityFor('wolf')).toBe('epic');expect(rarityFor('cat')).toBe('rare')
  expect(starCap('ssr46')).toBe(18)
 })
 it('rejects locked and duplicate legendary cards',()=>{
  expect(validateDeck(catalog,previewRoster,['frost-lord'])).toBe('Карта не открыта')
  expect(validateDeck(catalog,previewRoster,['ssr46','ssr46'])).toBe('Лимит копий')
  expect(validateDeck(catalog,previewRoster,['ssr46','ice-bead','ice-bead'])).toBeNull()
 })
})
describe('deterministic combat',()=>{
 it('rejects invalid actions without mutation; deploy freeze and summon',()=>{
  const b=setup();b.sides[1].board[7]=unit('cultist')
  const snapshot=JSON.stringify(b)
  const bad=dispatch(catalog,b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:0,target:target(0,0)})
  expect(bad.ok).toBe(false);expect(bad.state).toBe(b);expect(JSON.stringify(b)).toBe(snapshot)
  let n=play(b,'ssr46',0,{kind:'row',side:1,row:1})
  expect(n.sides[0].board[0]?.health).toBe(6);expect(n.sides[1].board[7]?.frozenUntil).toBe(1)
  expect(n.sides[0].mana).toBe(4);expect(n.sides[0].board[0]?.canAttack).toBe(false);expect(JSON.stringify(b)).toBe(snapshot)
  n=act(n,{kind:'end',side:0})
  expect(n.sides[0].board[1]?.card).toBe('ice-elemental');expect(n.sides[0].board[2]?.card).toBe('ice-elemental');expect(attackTargets(catalog,n,1,7)).toEqual([])
  n=act(n,{kind:'end',side:1});expect(n.sides[1].board[7]?.frozenUntil).toBe(0)
 })
 it('attacks across rows and hero, subject to taunt, with simultaneous damage and armor',()=>{
  const b=setup();b.sides[0].board[4]=unit('pride-hunter');b.sides[1].board[0]=unit('cultist-guard',51);b.sides[1].board[7]=unit('cultist',52)
  expect(attackTargets(catalog,b,0,4)).toEqual([target(1,0)])
  let n=act(b,{kind:'attack',side:0,slot:4,target:target(1,0)})
  expect(n.sides[1].board[0]?.armor).toBe(0);expect(n.sides[1].board[0]?.health).toBe(2);expect(n.sides[0].board[4]?.health).toBe(1)
  expect(attackTargets(catalog,n,0,4)).toEqual([])
  b.sides[1].board[0]=null;expect(attackTargets(catalog,b,0,4)).toContainEqual({kind:'hero',side:1})
  n=act(b,{kind:'attack',side:0,slot:4,target:target(1,7)})
  expect(n.sides[1].board[7]).toBeNull();expect(n.sides[0].board[4]?.attack).toBe(4)
 })
 it('supports eight slots and refuses occupied/out-of-range slots',()=>{
  const b=setup();for(let i=0;i<8;i++)b.sides[0].board[i]=unit('cultist',100+i)
  const h=b.sides[0].hand[0].uid
  expect(dispatch(catalog,b,{kind:'play',side:0,hand:h,slot:7}).ok).toBe(false)
  expect(dispatch(catalog,b,{kind:'play',side:0,hand:h,slot:8 as Slot}).ok).toBe(false)
 })
 it('resolves ice spells and row scope',()=>{
  const b=setup();b.sides[1].board[0]=unit('frost-lord',51);b.sides[1].board[4]=unit('frost-lord',52)
  let n=play(b,'ice-bead',undefined,target(1,0));expect(n.sides[1].board[0]?.frozenUntil).toBe(1)
  n=play(n,'ice-crack',undefined,target(1,0));expect(n.sides[1].board[0]?.health).toBe(1)
  n=play(n,'white-night',undefined,{kind:'row',side:1,row:1});expect(n.sides[1].board[4]?.health).toBe(4);expect(n.sides[1].board[4]?.frozenUntil).toBe(1);expect(n.sides[1].board[0]?.health).toBe(1)
 })
 it('freezes from retaliation for the next own turn',()=>{
  let b=setup();b.sides[0].board[0]=unit('frost-lord');b.sides[1].board[7]=unit('frost-guard',51);b.sides[1].board[7]!.health=10
  b=act(b,{kind:'attack',side:0,slot:0,target:target(1,7)})
  expect(b.sides[0].board[0]?.frozenUntil).toBe(2)
  b=act(b,{kind:'end',side:0});b=act(b,{kind:'end',side:1});expect(attackTargets(catalog,b,0,0)).toEqual([])
  b=act(b,{kind:'end',side:0});expect(b.sides[0].board[0]?.frozenUntil).toBe(0)
 })
 it('returns targets to hand, revives without deploy and caps mana',()=>{
  let b=setup('cel');b.sides[1].board[4]=unit('cultist');b=play(b,'cel',0,target(1,4));expect(b.sides[1].board[4]).toBeNull();expect(b.sides[1].hand.some(h=>h.card==='cultist')).toBe(true)
  b=setup('ssr45');b.sides[0].grave=['ssr46'];b=play(b,'ssr45',0);expect(b.sides[0].board[1]?.card).toBe('ssr46');expect(b.sides[0].grave).toEqual([])
  b=setup('ssr23');b=play(b,'ssr23',0);expect(b.sides[0].maxMana).toBe(10)
 })
 it('rush cannot attack hero on deployment, and Estel gets temporary attack',()=>{
  let b=setup('tiger');b.sides[1].board[0]=unit('cultist');b=play(b,'tiger',0)
  expect(attackTargets(catalog,b,0,0)).toEqual([target(1,0)])
  b=setup('ssr09');b.sides[0].board[0]=unit('ssr09');b.sides[1].board[0]=unit('cultist')
  b=act(b,{kind:'attack',side:0,slot:0,target:target(1,0)});expect(b.sides[0].board[0]?.tempAttack).toBe(2)
  b=act(b,{kind:'end',side:0});expect(b.sides[0].board[0]?.tempAttack).toBe(0)
 })
 it('replays training deterministically and stops after a winner',()=>{
  function replay(){let b=training(previewRoster);for(let i=0;i<25&&b.winner===null;i++)b=trainingOpponent(act(b,{kind:'end',side:0}));return b}
  const b=replay();expect(b).toEqual(replay());expect(b.winner).not.toBeNull()
  expect(dispatch(catalog,b,{kind:'end',side:b.active}).ok).toBe(false)
 })
})

describe('battle presentation',()=>{
 it('records accepted scripted actions as independent immutable snapshots',()=>{
  const start=act(training(previewRoster),{kind:'end',side:0})
  const snapshot=JSON.stringify(start),steps=trainingOpponentSteps(start)
  expect(steps.length).toBeGreaterThan(1)
  expect(steps[0].before).toBe(start)
  for(let i=0;i<steps.length;i++){
   if(i>0)expect(steps[i].before).toBe(steps[i-1].after)
   expect(dispatch(catalog,steps[i].before,steps[i].command)).toEqual({ok:true,state:steps[i].after})
  }
  expect(steps.at(-1)?.after).toEqual(trainingOpponent(start))
  expect(JSON.stringify(start)).toBe(snapshot)
  expect(trainingOpponentSteps(training(previewRoster))).toEqual([])
 })
 it('reports absorbed armor without leaking an enemy draw',()=>{
  const b=setup();b.sides[0].board[4]=unit('tiger');b.sides[1].board[0]=unit('cultist-guard',51)
  const n=act(b,{kind:'attack',side:0,slot:4,target:target(1,0)})
  const hit=n.events.find(e=>e.type==='damage'&&e.target?.kind==='unit'&&e.target.side===1)!
  expect(hit.absorbed).toBe(1)
  expect(eventText(catalog,b,n,hit)).toContain('броня −1')
  expect(eventText(catalog,b,n,{type:'draw',side:1,card:'cultist-guard'})).toBe('Орден берёт карту')
 })
 it('keeps stable theme ids and separates scrolling from card dragging',()=>{
  expect(arenas).toHaveLength(6)
  expect(arenaMeta('forge').id).toBe('forge')
  expect(arenaMeta('unknown').id).toBe('forest')
  expect(gestureDirection('card',3,3)).toBe('pending')
  expect(gestureDirection('card',35,5)).toBe('scroll')
  expect(gestureDirection('card',5,-35)).toBe('drag')
  expect(gestureDirection('unit',35,5)).toBe('drag')
 })
})
