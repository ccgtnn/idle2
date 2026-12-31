import {describe,expect,it} from 'vitest'
import {pool,castIds} from '../src/core/cast'
import {earlyCards,earlyIds} from '../src/modules/cards/early-sets'
import {availableCards,ownedSets,trainingDeck,previewRoster,catalog,validateDeck,copyLimit,dispatch,startBattle,aims,starCap,rarityFor,type Unit,type HeroStars,type Slot,type Command} from '../src/modules/cards/index'
import {cardsHref,parseRoster} from '../src/apps/cards/roster'
const starter=(ids:readonly HeroStars['id'][]):HeroStars[]=>ids.map(id=>({id,stars:1}))
describe('V0.14 real starting collection',()=>{
 it('covers the entire R/SR cast with at least two independently collectible cards each',()=>{
  expect(new Set(earlyIds)).toEqual(new Set(castIds.filter(id=>pool[id].rank!=='SSR')))
  expect(earlyIds.filter(id=>pool[id].rank==='R')).toHaveLength(8)
  expect(earlyIds.filter(id=>pool[id].rank==='SR')).toHaveLength(12)
  expect(earlyCards).toHaveLength(40)
  expect(new Set(earlyCards.map(c=>c.art)).size).toBe(40)
  for(const id of earlyIds){
   const set=ownedSets(catalog,starter([id]))[0]
   expect(set.hero.rarity).toBe(rarityFor(id))
   expect(set.cap).toBe(pool[id].rank==='SR'?4:3)
   expect(set.entries.filter(e=>e.unlocked).map(e=>e.card.unlockAt)).toEqual([0,1])
   expect(set.entries[1].card.rarity).toBe('rare')
   expect(set.unlocked).toBe(2)
   expect(availableCards(catalog,[{id,stars:0}])).toHaveLength(0)
   expect(ownedSets(catalog,[{id,stars:99}])[0].stars).toBe(starCap(id))
   const d=trainingDeck(starter([id]),id)
   expect(d).toHaveLength(4);expect(d[0]).toBe(id);expect(validateDeck(catalog,starter([id]),d)).toBeNull()
  }
 })
 it('provides a legal creature-first deck without SSR, including the actual roster bridge',()=>{
  for(const ids of [['cat','r02','r03','r04','r07'],['wolf','sr02','sr03','sr04','sr06'],['cat','r02','sr03','sr06','fox'],['cat','r02','sr03','sr06','ssr46']] as const){
   const roster=starter(ids)
   const href=cardsHref(Object.fromEntries(roster.map(h=>[h.id,{stars:h.stars,level:1}])))
   expect(parseRoster(href.slice(href.indexOf('#')))).toEqual(roster)
   const d=trainingDeck(roster)
   expect(d.length).toBe(ids.some(id=>id==='ssr46')?19:20)
   expect(validateDeck(catalog,roster,d)).toBeNull()
   expect(d).toEqual(trainingDeck(roster))
   expect(catalog[d[0]].type).toBe('unit')
   for(const id of new Set(d))expect(d.filter(x=>x===id).length).toBeLessThanOrEqual(copyLimit(catalog[id]))
   for(const h of roster){
    const focused=trainingDeck(roster,h.id)
    for(const c of availableCards(catalog,[h]))expect(focused).toContain(c.id)
   }
  }
  expect(trainingDeck([])).toEqual([])
  for(const id of earlyIds){
   const d=trainingDeck(previewRoster,id)
   expect(d).toHaveLength(30);expect(d).toContain(id)
   expect(d.slice(0,4)).toContain(id)
   expect(validateDeck(catalog,previewRoster,d)).toBeNull()
  }
 })
 it.each(earlyCards.map(c=>[c.id,c] as const))('plays %s with existing engine handlers and correct mana',(_id,c)=>{
  const b=startBattle(catalog,[[c.id],Array(10).fill('cultist')],{seed:14})
  b.sides[0].mana=10;b.sides[0].maxMana=10
  b.sides[0].hand=[{uid:b.nextId++,card:c.id}];b.sides[0].deck=['cat','r02','wolf']
  const unit:Unit={uid:100,card:'cultist-guard',attack:1,health:2,maxHealth:4,armor:1,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0}
  b.sides[0].board[7]=unit;b.sides[0].grave=['cat'];b.sides[1].board[2]={...unit,uid:101}
  const target=c.aim?aims(b,0,c.aim)[0]:undefined
  const before=JSON.stringify(b),command:Command={kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:c.type==='unit'?0 as Slot:undefined,target}
  const r=dispatch(catalog,b,command);expect(r.ok,c.id).toBe(true)
  if(!r.ok)throw Error(r.reason)
  expect(r.state.sides[0].mana).toBe(10-c.mana)
  expect(JSON.stringify(b)).toBe(before)
  expect(dispatch(catalog,b,command)).toEqual(r)
 })
})

it('starter effects create real board advantages, not merely card text',()=>{
 const b=startBattle(catalog,[['sr06','wolf','pack-shield'],['cultist-guard']],{seed:14})
 b.sides[0].mana=10;b.sides[0].maxMana=10
 b.sides[0].hand=['sr06','wolf','pack-shield'].map(card=>({uid:b.nextId++,card}))
 const play=(state:typeof b,id:string,slot?:Slot,target?:{kind:'unit';side:0;slot:Slot})=>{
  const r=dispatch(catalog,state,{kind:'play',side:0,hand:state.sides[0].hand.find(h=>h.card===id)!.uid,slot,target})
  if(!r.ok)throw Error(r.reason)
  return r.state
 }
 const brina=play(b,'sr06',0)
 expect(brina.sides[0].board.filter(u=>u?.card==='emerald-beetle')).toHaveLength(1)
 const blocker=play(brina,'wolf',2)
 expect(blocker.sides[0].board[2]).toMatchObject({armor:1,health:4})
 const shield=play(blocker,'pack-shield',undefined,{kind:'unit',side:0,slot:2})
 expect(shield.sides[0].board[2]).toMatchObject({armor:3,health:6,maxHealth:6})
})
