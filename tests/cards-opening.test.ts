import {describe,expect,it} from 'vitest'
import {catalog,startBattle,dispatch,openingLimit,training,campaignBattle,emptyCampaign,previewRoster,heroAttackTargets,heroPowerTargets,archetypes,fillDeck,deckStats,trainingDeck,validateDeck,type Battle,type Command,type CardId} from '../src/modules/cards/index'
const player=['ice-bead','frost-fox','ice-crack','life-seed','flame-arrow','ssr46','ssr23','coral-blade']
const enemy=Array(8).fill('cultist') as string[]
const started=(deck:readonly string[]=player,seed=11)=>startBattle(catalog,[deck,enemy],{seed,opening:true})
const resolve=(b:Battle,uids:readonly number[])=>{const r=dispatch(catalog,b,{kind:'mulligan',side:0,uids});expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);return r.state}
const hand=(b:Battle)=>b.sides[0].hand.map(h=>h.card)
const all=(b:Battle)=>[...hand(b),...b.sides[0].deck].sort()
describe('Opening hand',()=>{
 it('pauses before any turn, prevents play/end/attacks/power or concession and does not mutate rejected state',()=>{
  const b=started(),copy=structuredClone(b)
  expect(b).toMatchObject({opening:true,turn:0,revision:0,active:0})
  expect(hand(b)).toEqual(player.slice(0,3))
  expect(b.sides.map(f=>[f.mana,f.turns,f.fatigue])).toEqual([[0,0,0],[0,0,0]])
  const invalid:Command[]=[
   {kind:'end',side:0},{kind:'concede',side:0},{kind:'play',side:0,hand:b.sides[0].hand[0].uid},
   {kind:'heroPower',side:0,target:{kind:'hero',side:1}},
   {kind:'heroAttack',side:0,target:{kind:'hero',side:1}},
   {kind:'attack',side:0,slot:0,target:{kind:'hero',side:1}},
   {kind:'end',side:1},
  ]
  for(const command of invalid){const r=dispatch(catalog,b,command);expect(r.ok).toBe(false);expect(r.state).toBe(b)}
  expect(heroAttackTargets(catalog,b,0)).toEqual([]);expect(heroPowerTargets(b,0)).toEqual([])
  expect(b).toEqual(copy)
 })
 it('keeping the hand preserves legacy opening, seed and opponents; draws the normal fourth card once',()=>{
  const b=started(),done=resolve(b,[]),legacy=startBattle(catalog,[player,enemy],{seed:11})
  expect(done.opening).toBeUndefined()
  expect(done.sides).toEqual(legacy.sides);expect(done.seed).toBe(legacy.seed)
  expect(done.nextId).toBe(legacy.nextId);expect(done.turn).toBe(1);expect(done.revision).toBe(1)
  expect(hand(done)).toEqual(player.slice(0,4))
  expect(done.events.map(e=>e.type)).toEqual(['mulligan','turn','draw'])
  expect(dispatch(catalog,done,{kind:'mulligan',side:0,uids:[]})).toMatchObject({ok:false,state:done})
 })
 it('replaces exactly chosen slots from the reserve before shuffling returns, retaining unchosen UIDs and card quantities',()=>{
  const b=started(),old=structuredClone(b),uids=[b.sides[0].hand[2].uid,b.sides[0].hand[0].uid]
  const done=resolve(b,uids)
  expect(hand(done).slice(0,3)).toEqual([player[3],player[1],player[4]])
  expect(done.sides[0].hand[1]).toEqual(b.sides[0].hand[1])
  expect(done.sides[0].hand[0].uid).not.toBe(b.sides[0].hand[0].uid)
  expect(done.sides[0].hand[2].uid).not.toBe(b.sides[0].hand[2].uid)
  expect(all(done)).toEqual([...player].sort());expect(done.sides[1]).toEqual(b.sides[1])
  expect(done).toEqual(resolve(b,[...uids].reverse()))
  expect(done.sides[0].uniqueDeck).toBe(true);expect(b).toEqual(old)
 })
 it('supports swapping all three, with a deterministic seed and no duplicates of physical instances',()=>{
  const b=started(),done=resolve(b,b.sides[0].hand.map(h=>h.uid))
  expect(hand(done).slice(0,3)).toEqual(player.slice(3,6))
  const ids=done.sides.flatMap(f=>f.hand.map(h=>h.uid))
  expect(new Set(ids).size).toBe(ids.length)
  expect(all(done)).toEqual([...player].sort())
  const replay=started();expect(resolve(replay,replay.sides[0].hand.map(h=>h.uid))).toEqual(done)
  const repeated=started(['ice-bead','ice-bead','frost-fox','ice-bead','ssr46','life-seed'])
  const resolved=resolve(repeated,[repeated.sides[0].hand[0].uid])
  expect(hand(resolved)[0]).toBe('ice-bead')
  expect(resolved.sides[0].hand[0].uid).not.toBe(repeated.sides[0].hand[0].uid)
  expect(resolved.sides[0].uniqueDeck).toBe(false)
 })
 it('rejects malformed, repeated and enemy UIDs, and enforces the reserve limit without fatigue during setup',()=>{
  const b=started(player.slice(0,4)),uid=b.sides[0].hand[0].uid
  expect(openingLimit(b)).toBe(1)
  for(const uids of [[uid,uid],[b.sides[1].hand[0].uid],[NaN],[999],[uid,b.sides[0].hand[1].uid]]){
   expect(dispatch(catalog,b,{kind:'mulligan',side:0,uids})).toMatchObject({ok:false,state:b})
  }
  expect(hand(resolve(b,[uid]))[0]).toBe(player[3])
  for(const n of [1,2,3]){
   const short=started(player.slice(0,n))
   expect(openingLimit(short)).toBe(0);expect(short.sides[0].health).toBe(24)
   const next=resolve(short,[]);expect(next.sides[0].health).toBe(23);expect(next.sides[0].fatigue).toBe(1)
   expect(next.sides[0].hand.length).toBe(n);expect(all(next)).toEqual(player.slice(0,n).sort())
  }
 })
 it('both battle modes use the chosen deck, respect random seed and preserve opponent order',()=>{
  const custom={cards:player,seed:423}
  for(const b of [training(previewRoster,undefined,false,'acolytes',false,custom,true),campaignBattle(previewRoster,'novice',emptyCampaign(),undefined,false,false,custom,true)]){
   expect(b.opening).toBe(true);expect(all(b)).toEqual([...player].sort())
   const next=resolve(b,[b.sides[0].hand[0].uid])
   expect(next.sides[1]).toEqual(b.sides[1]);expect(next.turn).toBe(1);expect(all(next)).toEqual([...player].sort())
  }
 })
})
describe('Archetype-aware deck fill',()=>{
 it('retains manual cards, favours the intended pair and gives every archetype a varied legal curve',()=>{
  for(const a of archetypes){
   const manual=[...a.heroes] as CardId[],singleton=a.id==='singleton'
   const result=fillDeck(catalog,previewRoster,{name:a.name,cards:manual,singleton},trainingDeck(previewRoster))
   const stats=deckStats(catalog,result.cards)
   expect(result.cards.slice(0,2),a.name).toEqual(manual)
   expect(result.cards.length,a.name).toBe(30);expect(validateDeck(catalog,previewRoster,result.cards),a.name).toBeNull()
   expect(result.cards.filter(id=>a.heroes.some(h=>catalog[id].hero===h)).length,a.name).toBeGreaterThanOrEqual(8)
   expect(stats.buckets[1],a.name).toBeLessThanOrEqual(9)
   expect(stats.buckets.slice(1,4).reduce((n,v)=>n+v,0),a.name).toBeGreaterThanOrEqual(11)
   expect(stats.types.unit,a.name).toBeGreaterThanOrEqual(10)
   if(singleton)expect(stats.unique).toBe(true)
   expect(fillDeck(catalog,previewRoster,result,[])).toBe(result)
  }
 })
})
