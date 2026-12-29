import {catalog} from './catalog'
import {availableCards} from './collection'
import {dispatch,startBattle} from './engine'
import {aims,attackTargets,heroAttackTargets,heroPowerTargets,unitAt,vacant} from './targets'
import {heroPowers} from './hero'
import {slots,type Battle,type BattleStep,type Command,type HeroStars} from './model'
// An explicit training fixture, not the main game's roster or an AI strategy.
export const previewRoster:readonly HeroStars[]=[{id:'ssr46',stars:5},{id:'tiger',stars:4},{id:'ssr09',stars:4},{id:'cel',stars:4},{id:'ssr23',stars:4},{id:'ssr44',stars:4},{id:'ssr45',stars:4},{id:'ssr35',stars:4},{id:'ssr48',stars:4},{id:'ssr38',stars:4}]
export function trainingDeck(roster:readonly HeroStars[],focus?:HeroStars['id']){
 const available=availableCards(catalog,roster),ids=new Set(available.map(c=>c.id))
 const themed=available.filter(c=>c.hero===focus),deck:string[]=[]
 const add=(id:string)=>{if(ids.has(id)&&deck.length<30&&deck.filter(c=>c===id).length<(catalog[id].rarity==='legendary'?1:2))deck.push(id)}
 if(focus&&themed.length){
  const ordered=[...themed].sort((a,b)=>a.mana-b.mana)
  for(const c of ordered)add(c.id)
  for(const c of ordered)if(c.rarity!=='legendary')add(c.id)
 }else for(const id of ['ice-bead','frost-fox','ice-crack','life-seed'])add(id)
 // Interleave legends with inexpensive support rather than drawing all high-cost cards first.
 const legends=available.filter(c=>c.rarity==='legendary'&&!deck.includes(c.id))
 const ordered=available.filter(c=>c.rarity!=='legendary').sort((a,b)=>a.mana-b.mana)
 const unique=ordered.filter(c=>!deck.includes(c.id))
 while(legends.length||unique.length){
  for(let i=0;i<3&&unique.length;i++)add(unique.shift()!.id)
  if(legends.length)add(legends.shift()!.id)
 }
 for(const c of ordered)add(c.id)
 return deck
}
export function training(roster:readonly HeroStars[],focus?:HeroStars['id']){
 const enemy=Array.from({length:16},(_,i)=>i%3===2?'cultist-guard':'cultist')
 return startBattle(catalog,[trainingDeck(roster,focus),enemy],{seed:46})
}
// Deterministic scripted encounter: the order is fixed, no scoring or hidden-hand inspection.
export function trainingOpponentSteps(b:Battle):BattleStep[]{
 let state=b
 const steps:BattleStep[]=[]
 if(state.active!==1||state.winner!==null)return steps
 const run=(a:Command)=>{const r=dispatch(catalog,state,a);if(r.ok){steps.push({before:state,after:r.state,command:a});state=r.state}}
 for(const slot of slots){
  const possible=attackTargets(catalog,state,1,slot)
  const target=possible.find(t=>t.kind==='hero')??possible[0]
  if(target)run({kind:'attack',side:1,slot,target})
 }
 const heroTargets=heroAttackTargets(catalog,state,1)
 const victim=heroTargets.find(t=>t.kind==='hero')??heroTargets[0]
 if(victim)run({kind:'heroAttack',side:1,target:victim})
 const options=heroPowerTargets(state,1)
 const p=heroPowers[state.sides[1].power]
 if(p.kind==='heal'){
  const wounded=options.map(t=>{const v=t.kind==='hero'?state.sides[1]:unitAt(state,t);return {t,missing:v?Math.max(0,v.maxHealth-v.health):0}})
   .filter(e=>e.missing>0).sort((a,b)=>b.missing-a.missing)
  if(wounded.length)run({kind:'heroPower',side:1,target:wounded[0].t})
 }else if(options.length)run({kind:'heroPower',side:1,target:options.find(t=>t.kind==='hero')??options[0]})
 for(const hand of [...state.sides[1].hand]){
  const card=catalog[hand.card],slot=card.type==='unit'?vacant(state,1):undefined
  if(card.type==='unit'&&slot===undefined)continue
  const target=card.aim?aims(state,1,card.aim)[0]:undefined
  run({kind:'play',side:1,slot,hand:hand.uid,target})
 }
 run({kind:'end',side:1});return steps
}

export function trainingOpponent(b:Battle):Battle{
 const steps=trainingOpponentSteps(b)
 return steps.at(-1)?.after??b
}
