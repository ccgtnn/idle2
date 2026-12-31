import {v17Ids} from './hero-sets-v17'
import {v16Ids} from './hero-sets-v16'
import {v15Ids} from './hero-sets-v15'
import {earlyIds} from './early-sets'
import {pairedHero,singletonFocus} from './archetypes'
import {catalog} from './catalog'
import {battleDeck,fillDeck,type CustomBattleDeck} from './decks'
import {availableCards,copyLimit,deckLimit,rarityFor,starCap} from './collection'
import {dispatch,startBattle} from './engine'
import {aims,attackTargets,heroAttackTargets,heroPowerTargets,unitAt,vacant} from './targets'
import {heroPowers} from './hero'
import {slots,type Battle,type BattleStep,type Command,type HeroStars} from './model'
// An explicit training fixture, not the main game's roster or an AI strategy.
export const previewRoster:readonly HeroStars[]=[{id:'ssr46',stars:5},{id:'tiger',stars:4},{id:'ssr09',stars:4},{id:'cel',stars:4},{id:'ssr23',stars:4},{id:'ssr44',stars:4},{id:'ssr45',stars:4},{id:'ssr35',stars:4},{id:'ssr48',stars:4},{id:'ssr38',stars:4},{id:'ssr42',stars:4},{id:'ssr34',stars:4},{id:'ssr26',stars:4},{id:'ssr36',stars:4},{id:'ssr16',stars:4},{id:'ssr20',stars:4},{id:'ssr30',stars:4},{id:'ssr25',stars:4},{id:'ssr33',stars:4},{id:'ssr27',stars:4},{id:'ssr07',stars:4},{id:'ssr05',stars:4},{id:'ssr18',stars:4},{id:'ssr40',stars:4},{id:'ssr06',stars:4},{id:'ssr29',stars:4},{id:'ssr39',stars:4},{id:'ssr47',stars:4},...v15Ids.map(id=>({id,stars:4})),...v16Ids.map(id=>({id,stars:4})),...v17Ids.map(id=>({id,stars:4})),...earlyIds.map(id=>({id,stars:1}))]
// Explicit demo-only expansion. Keep the baseline fixture stable and never
// inflate the stars supplied by the main game's collection contract.
export const expandedPreviewRoster:readonly HeroStars[]=previewRoster.map(h=>({
 ...h,stars:Math.min(starCap(h.id),Math.max(h.stars,...Object.values(catalog).filter(c=>c.hero===h.id).map(c=>c.unlockAt??0)))
}))
export function trainingDeck(roster:readonly HeroStars[],focus?:HeroStars['id'],unique=singletonFocus(focus),paired=false){
 const all=availableCards(catalog,roster)
 const lower=all.filter(c=>c.hero&&rarityFor(c.hero)!=='legendary')
 const legendsAndSets=all.filter(c=>c.hero&&rarityFor(c.hero)==='legendary')
 // Preserve established SSR opening hands when the old collection fills a legal deck.
 const legacyCapacity=legendsAndSets.reduce((sum,c)=>sum+copyLimit(c,unique),0)
 if(lower.length&&(legacyCapacity<deckLimit||focus&&rarityFor(focus)!=='legendary'))return earlyDeck(roster,all,focus,unique)
 const available=legacyCapacity>=deckLimit?legendsAndSets:all,ids=new Set(available.map(c=>c.id))
 const themed=available.filter(c=>c.hero===focus),deck:string[]=[]
 const add=(id:string)=>{if(ids.has(id)&&deck.length<deckLimit&&deck.filter(c=>c===id).length<copyLimit(catalog[id],unique))deck.push(id)}
 if(focus&&themed.length){
  const partner=paired?pairedHero(focus):undefined
  const secondary=partner?available.filter(c=>c.hero===partner):[]
  // Preserve the chosen heroine's opening hand; add each partner card before duplicates.
  const ordered=[...themed].sort((a,b)=>a.mana-b.mana).concat(secondary.sort((a,b)=>a.mana-b.mana))
  for(const c of ordered)add(c.id)
  if(!unique)for(const c of ordered)if(c.rarity!=='legendary')add(c.id)
 }else for(const id of ['ice-bead','frost-fox','ice-crack','life-seed'])add(id)
 // Interleave legends with inexpensive support rather than drawing all high-cost cards first.
 const legends=available.filter(c=>c.rarity==='legendary'&&!deck.includes(c.id))
 const ordered=available.filter(c=>c.rarity!=='legendary').sort((a,b)=>a.mana-b.mana)
 const remaining=ordered.filter(c=>!deck.includes(c.id))
 while(legends.length||remaining.length){
  for(let i=0;i<3&&remaining.length;i++)add(remaining.shift()!.id)
  if(legends.length)add(legends.shift()!.id)
 }
 for(const c of ordered)add(c.id)
 return deck
}
// Initial access: a legal, creature-first opening even for a tiny non-SSR roster.
// The existing builder fills only owned cards and respects the chosen copy limit.
function earlyDeck(roster:readonly HeroStars[],available:ReturnType<typeof availableCards>,focus:HeroStars['id']|undefined,unique:boolean){
 const chosen=available.filter(c=>c.hero===focus).map(c=>c.id)
 const filled=fillDeck(catalog,roster,{name:'Ранний набор',cards:chosen,singleton:unique},available.filter(c=>c.hero&&rarityFor(c.hero)!=='legendary').map(c=>c.id))
 const rest=[...filled.cards].sort((a,b)=>catalog[a].mana-catalog[b].mana||Number(catalog[b].type==='unit')-Number(catalog[a].type==='unit'))
 const front:string[]=[]
 const take=(match:(id:string)=>boolean)=>{const i=rest.findIndex(match);if(i!==-1)front.push(rest.splice(i,1)[0])}
 take(id=>catalog[id].type==='unit')
 if(focus&&!front.includes(focus))take(id=>id===focus)
 take(id=>catalog[id].type==='unit'&&catalog[id].mana<=3)
 if(focus)take(id=>catalog[id].hero===focus&&!front.includes(id))
 take(id=>catalog[id].mana<=2)
 return [...front,...rest]
}
export const encounters=[{id:'acolytes',name:'Послушники'},{id:'ambush',name:'Засада ордена'}] as const
export type EncounterId=typeof encounters[number]['id']
export function training(roster:readonly HeroStars[],focus?:HeroStars['id'],unique=singletonFocus(focus),encounter:EncounterId='acolytes',paired=false,custom?:CustomBattleDeck,opening=false){
 const enemy=encounter==='ambush'?['cultist','snare-thread','thorn-ambush','cultist-guard','false-trail','cultist','echo-warden','cultist-guard','snare-thread','cultist','echo-warden','thorn-ambush','cultist-guard','false-trail','cultist','cultist-guard']:Array.from({length:16},(_,i)=>i%3===2?'cultist-guard':'cultist')
 const player=custom?battleDeck(catalog,roster,custom):trainingDeck(roster,focus,unique,paired)
 return startBattle(catalog,[player,enemy],{seed:custom?.seed??46,opening,shuffle:custom?[true,false]:false})
}
// Deterministic scripted encounter: the order is fixed, no scoring or hidden-hand inspection.
export function trainingOpponentSteps(b:Battle,campaign=false):BattleStep[]{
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
 const weakest=(options:ReturnType<typeof aims>)=>[...options].sort((a,b)=>(unitAt(state,a)?.health??Infinity)-(unitAt(state,b)?.health??Infinity))[0]
 const usePower=()=>{
  const options=heroPowerTargets(state,1),p=heroPowers[state.sides[1].power]
  if(p.kind==='heal'){
   const wounded=options.map(t=>{const v=t.kind==='hero'?state.sides[1]:unitAt(state,t);return {t,missing:v?Math.max(0,v.maxHealth-v.health):0}})
    .filter(e=>e.missing>0).sort((a,b)=>b.missing-a.missing)
   if(wounded.length)run({kind:'heroPower',side:1,target:wounded[0].t})
  }else if(options.length){
   if(campaign&&p.kind==='armor'&&state.sides[1].armor>=6)return
   if(campaign&&p.kind==='summon'&&state.sides[1].board.filter(Boolean).length>=5)return
   // Fixed public-board priorities, no opponent hand inspection or search.
   const target=p.kind==='freeze'?options.find(t=>!unitAt(state,t)?.frozenUntil)??options[0]
    :p.kind==='poison'?[...options].sort((a,b)=>(unitAt(state,a)?.poison??0)-(unitAt(state,b)?.poison??0))[0]
    :p.kind==='sacrifice'?weakest(options):options.find(t=>t.kind==='hero')??options[0]
   run({kind:'heroPower',side:1,target})
  }
 }
 // Campaign alternates its spending priorities; training retains the original script.
 if(!campaign||state.sides[1].turns%2===0)usePower()
 for(const hand of [...state.sides[1].hand]){
  const card=catalog[hand.card],slot=card.type==='unit'?vacant(state,1):undefined
  if(card.type==='unit'&&slot===undefined)continue
  // Don't overwrite a usable weapon. Training fixtures retain the old behavior.
  if(campaign&&card.type==='weapon'&&state.sides[1].weapon)continue
  const options=card.aim?aims(state,1,card.aim):[]
  const target=card.type==='spell'&&card.effect.kind==='sacrifice'?weakest(options):options[0]
  run({kind:'play',side:1,slot,hand:hand.uid,target})
 }
 if(campaign)usePower()
 run({kind:'end',side:1});return steps
}

export function trainingOpponent(b:Battle):Battle{
 const steps=trainingOpponentSteps(b)
 return steps.at(-1)?.after??b
}
