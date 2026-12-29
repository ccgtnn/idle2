import {catalog} from './catalog'
import {availableCards} from './collection'
import {dispatch,startBattle} from './engine'
import {attackTargets,heroAttackTargets,heroPowerTargets,unitAt,vacant} from './targets'
import {heroPowers} from './hero'
import {slots,type Battle,type BattleStep,type Command,type HeroStars} from './model'
// An explicit training fixture, not the main game's roster or an AI strategy.
export const previewRoster:readonly HeroStars[]=[{id:'ssr46',stars:5},{id:'tiger',stars:1},{id:'ssr09',stars:1},{id:'cel',stars:1},{id:'ssr23',stars:1},{id:'ssr44',stars:1},{id:'ssr45',stars:1}]
export function training(roster:readonly HeroStars[]){
 const ids=availableCards(catalog,roster).map(c=>c.id)
 const preferred=['ice-bead','frost-fox','ice-crack','ssr23','ssr46','frost-guard','white-night','tiger','ssr09','cel','ssr44','ssr45','frost-lord']
 const deck=preferred.filter(id=>ids.includes(id))
 for(const id of ids)if(catalog[id].rarity!=='legendary')deck.push(id)
 const enemy=Array.from({length:16},(_,i)=>i%3===2?'cultist-guard':'cultist')
 return startBattle(catalog,[deck,enemy],{seed:46})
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
  const slot=vacant(state,1)
  if(slot!==undefined)run({kind:'play',side:1,slot,hand:hand.uid})
 }
 run({kind:'end',side:1});return steps
}

export function trainingOpponent(b:Battle):Battle{
 const steps=trainingOpponentSteps(b)
 return steps.at(-1)?.after??b
}
