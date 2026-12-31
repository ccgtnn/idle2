import {describe,it,expect} from 'vitest'
import {catalog,dispatch,startBattle,type Battle,type Command} from '../src/modules/cards/index'
import {CardTrace,summarize,summarizePairs} from '../scripts/cards-study/metrics'
import {playCommands} from '../scripts/cards-study/policy'
const fixture=()=>startBattle(catalog,[['frost-fox','ice-bead','r03','frost-guard'],['cultist','cultist','cultist']],{shuffle:false})
function action(b:Battle,a:Command){const r=dispatch(catalog,b,a);if(!r.ok)throw Error(r.reason);return {before:b,after:r.state,command:a}}
describe('V0.19 offline card probes',()=>{
 it('offers optional unit deploy on an empty enemy board while targeted spells still require a target',()=>{
  const b=fixture();b.sides[0].mana=4
  const fox=b.sides[0].hand.find(h=>h.card==='frost-fox')!,bead=b.sides[0].hand.find(h=>h.card==='ice-bead')!
  const plays=playCommands(catalog,b).filter(a=>a.kind==='play')
  const foxCommands=plays.filter(a=>a.hand===fox.uid)
  expect(foxCommands.map(a=>a.slot)).toEqual([0,3,4,7])
  expect(foxCommands.every(a=>a.target===undefined)).toBe(true)
  expect(plays.some(a=>a.hand===bead.uid)).toBe(false)
 })
 it('counts legal opportunities once, ignores speculative dispatch and separates copied plays',()=>{
  const b=fixture();b.sides[0].mana=6
  const fox=b.sides[0].hand.find(h=>h.card==='frost-fox')!,bead=b.sides[0].hand.find(h=>h.card==='ice-bead')!
  const extra={uid:b.nextId++,card:'frost-fox',copied:true as const};b.sides[0].hand.push(extra)
  const t=new CardTrace();t.observe(b);t.observe(b);t.offer(fox.uid);t.offer(fox.uid);t.offer(bead.uid);t.offer(extra.uid)
  const unused=action(b,{kind:'play',side:0,hand:fox.uid,slot:0})
  expect(unused.after.sides[0].board[0]?.card).toBe('frost-fox')
  const actual=action(b,{kind:'play',side:0,hand:extra.uid,slot:1});t.accept(actual,4,2)
  const next=action(actual.after,{kind:'play',side:0,hand:fox.uid,slot:2});t.accept(next,3,2)
  const rows=t.finish(next.after)
  expect(rows.find(r=>r.id==='frost-fox')).toMatchObject({seen:1,eligible:1,played:1,copiedPlayed:1,mana:2,immediate:3,held:0})
  expect(rows.find(r=>r.id==='ice-bead')).toMatchObject({seen:1,eligible:1,played:0,held:1})
  expect(t.finish(next.after)).toEqual(rows)
  const sample={deck:"ice",stage:"acolyte",seed:1,policy:"pressure",winner:0 as const,turn:5,health:24,cards:rows}
  expect(summarizePairs([sample],{ice:["frost-fox","ice-bead"]})).toEqual([{deck:"ice",a:"frost-fox",b:"ice-bead",bothSeen:1,bothPlayed:0,bothPlayedWins:0,otherWins:1}])
  // Per-game measures cannot be inflated by duplicate copies in the deck.
  expect(summarize([{deck:'ice',stage:'acolyte',seed:1,policy:'pressure',winner:0,turn:5,health:24,cards:rows}],{ice:['frost-fox','frost-fox','ice-bead']},['frost-fox','ice-bead','cat'])).toMatchObject([
   {id:'frost-fox',deckGames:1,playedGames:1,playedWins:1,notPlayedWins:0},
   {id:'ice-bead',deckGames:1,seenGames:1,playedGames:0,notPlayedWins:1},
   {id:'cat',deckGames:0,seenGames:0,playedGames:0}
  ])
 })
})

describe('V0.19 balance changes',()=>{
 it('preserves the mana curve of the changed cards and gives the poison spell its promised draw',()=>{
  expect(Object.fromEntries(['survey-map','honey-balm','gate-bolt','ssr06','venom-drop','venom-wash','sapphire-verdict','ssr15','tide-route','mana-crystal','ley-lines'].map(id=>[id,catalog[id].mana]))).toEqual({'survey-map':1,'honey-balm':1,'gate-bolt':1,ssr06:7,'venom-drop':1,'venom-wash':3,'sapphire-verdict':3,ssr15:6,'tide-route':2,'mana-crystal':1,'ley-lines':3})
  const b=fixture();b.sides[0].mana=10;b.sides[0].maxMana=10
  b.sides[0].hand=[{uid:b.nextId++,card:'venom-drop'}]
  b.sides[0].deck=['ice-bead']
  b.sides[1].board[0]={uid:b.nextId++,card:'tiger',attack:3,health:6,maxHealth:6,armor:0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0}
  const n=action(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:1,slot:0}}).after
  expect(n.sides[1].board[0]?.poison).toBe(2)
  expect(n.sides[0].hand.map(h=>h.card)).toEqual(['ice-bead'])
  expect(n.sides[0].mana).toBe(9)
 })
 it('applies stronger armor and ether damage with real dispatch',()=>{
  const b=fixture();b.sides[0].mana=5;b.sides[0].maxMana=5
  b.sides[0].hand=['gate-bolt','mana-crystal','ley-lines'].map(card=>({uid:b.nextId++,card}))
  for(const side of [0,1] as const)b.sides[side].board[0]={uid:b.nextId++,card:'tiger',attack:3,health:6,maxHealth:6,armor:0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0}
  const gate=action(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:0,slot:0}}).after
  expect(gate.sides[0].board[0]).toMatchObject({health:7,maxHealth:7,armor:2})
  const mana=action(gate,{kind:'play',side:0,hand:gate.sides[0].hand[0].uid}).after
  expect(mana.sides[0]).toMatchObject({mana:5,armor:2})
  const ley=action(mana,{kind:'play',side:0,hand:mana.sides[0].hand[0].uid,target:{kind:'unit',side:1,slot:0}}).after
  expect(ley.sides[1].board[0]?.health).toBe(2)
  expect(ley.sides[0].mana).toBe(3)
 })
})
