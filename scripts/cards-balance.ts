// Offline, deterministic campaign study. Never imported by the game.
// Two shallow public-board policies; these are probes, not a human win-rate prediction.
import {writeFileSync} from 'node:fs'
import {campaignStages,campaignBattle,catalog,dispatch,trainingOpponentSteps,previewRoster,aims,vacant,attackTargets,heroAttackTargets,heroPowerTargets,slots,archetypes,fillDeck,trainingDeck,type Battle,type Command,type Target,type CampaignProgress,type HeroStars} from '../src/modules/cards/index'
type Policy='pressure'|'control'
const seeds=[11,46,106,211,337,503]
function playBattle(initial:Battle,policy:Policy){
 let b=initial
 const value=(s:Battle)=>{
  if(s.winner===0)return 1e6
  if(s.winner===1)return -1e6
  if(s.winner==='draw')return -100
  const side=(i:0|1)=>{
   const f=s.sides[i]
   const board=f.board.reduce((sum,u)=>sum+(u?1.4+u.attack*1.1+u.health*.65+u.armor*.45+(u.ward?1.15:0)+('taunt' in catalog[u.card]&&catalog[u.card].taunt?0.65:0)-(u.frozenUntil>f.turns?u.attack*.5:0):0),0)
   return board+(f.weapon?f.weapon.attack*Math.sqrt(f.weapon.durability):0)+f.hand.length*.75+f.secrets.length*1.25+f.mana*.20+f.maxMana*1.25+Math.min(f.cultistsFallen,8)*.12
  }
  const me=s.sides[0],enemy=s.sides[1]
  return side(0)-side(1)+(me.health+me.armor)*(policy==='control'?.75:.45)-(enemy.health+enemy.armor)*(policy==='pressure'?1.3:.6)
 }
 const run=(a:Command)=>{const r=dispatch(catalog,b,a);if(!r.ok)return false;b=r.state;return true}
 // One-step simulation only; policy reads public board, hand count and its own hand.
 // Simulation resolves the actual seeded effects, so this is not a fair competitive AI.
 const choose=(commands:Command[],minimum=0)=>{
  let best=minimum,selected:Battle|undefined
  const original=value(b)
  for(const c of commands){const r=dispatch(catalog,b,c);if(!r.ok)continue;const v=value(r.state)-original;if(v>best+1e-8){best=v;selected=r.state}}
  if(!selected)return false
  b=selected;return true
 }
 for(let round=0;round<40&&b.winner===null;round++){
  for(let k=0;k<35&&b.winner===null;k++){
   const f=b.sides[0],plays:Command[]=[]
   for(const h of f.hand){
    const c=catalog[h.card];if(c.mana>f.mana)continue
    const slot=c.type==='unit'?vacant(b,0):undefined
    if(c.type==='unit'&&slot===undefined||c.type==='weapon'&&f.weapon)continue
    const ts: (Target|undefined)[]=c.aim?aims(b,0,c.aim):[undefined]
    for(const target of ts)plays.push({kind:'play',side:0,hand:h.uid,slot,target})
   }
   if(choose(plays,.12))continue
   const attacks:Command[]=[]
   for(const slot of slots)for(const target of attackTargets(catalog,b,0,slot))attacks.push({kind:'attack',side:0,slot,target})
   for(const target of heroAttackTargets(catalog,b,0))attacks.push({kind:'heroAttack',side:0,target})
   if(choose(attacks,.005))continue
   if(choose(heroPowerTargets(b,0).map(target=>({kind:'heroPower',side:0,target})),.001))continue
   break
  }
  if(b.winner!==null)break
  run({kind:'end',side:0});b=trainingOpponentSteps(b,true).at(-1)?.after??b
 }
 return b
}
const output=process.argv[2]??'/tmp/cards-balance.json'
const progressionOnly=process.argv.includes('--progression-only')
const rows:{archetype:string;stage:string;seed:number;policy:Policy;winner:Battle['winner'];turn:number;health:number}[]=[]
if(!progressionOnly)for(const a of archetypes){
 const draft=fillDeck(catalog,previewRoster,{name:a.name,cards:[...a.heroes],singleton:a.id==='singleton'},trainingDeck(previewRoster,a.heroes[0],a.id==='singleton',true))
 for(const [i,s] of campaignStages.entries()){
  const progress:CampaignProgress={version:1,cleared:campaignStages.slice(0,i).map(s=>s.id)}
  for(const seed of seeds){
   const policy:Policy=seeds.indexOf(seed)%2===0?'pressure':'control'
   let b=campaignBattle(previewRoster,s.id,progress,undefined,false,false,{cards:draft.cards,seed},true)
   const opening=dispatch(catalog,b,{kind:'mulligan',side:0,uids:b.sides[0].hand.filter(h=>catalog[h.card].mana>=4).map(h=>h.uid)})
   if(!opening.ok)throw Error(opening.reason)
   b=playBattle(opening.state,policy)
   rows.push({archetype:a.id,stage:s.id,seed,policy,winner:b.winner,turn:b.turn,health:b.sides[0].health})
  }
 }
 console.log(a.id+': '+rows.filter(r=>r.archetype===a.id&&r.winner===0).length+'/'+(seeds.length*campaignStages.length))
}
if(!progressionOnly)writeFileSync(output,JSON.stringify(rows))
else {
 const starter:HeroStars[]=['cat','r02','r03','r04','r07'].map(id=>({id:id as HeroStars['id'],stars:1}))
 const runs:{profile:string;stage:string;seed:number;policy:Policy;winner:Battle['winner'];cardCount:number;mode:'shuffled'|'automatic'}[]=[]
 const profiles=[{name:'starter',roster:starter,focus:undefined},...archetypes.filter(a=>['ice','cult','nature'].includes(a.id)).flatMap(a=>[1,2,4].map(stars=>({name:a.id+'-'+stars,roster:[...starter,...a.heroes.map(id=>({id,stars}))],focus:a.heroes[0]})))]
 for(const p of profiles){
  const cards=trainingDeck(p.roster,p.focus,false,true)
  for(const [i,s] of campaignStages.entries()){
   if(![0,5,9,12].includes(i))continue
   const progress:CampaignProgress={version:1,cleared:campaignStages.slice(0,i).map(x=>x.id)}
   for(const [j,seed] of seeds.entries()){
    const policy:Policy=j%2===0?'pressure':'control'
    let b=campaignBattle(p.roster,s.id,progress,undefined,false,false,{cards,seed},true)
    const opening=dispatch(catalog,b,{kind:'mulligan',side:0,uids:b.sides[0].hand.filter(h=>catalog[h.card].mana>=4).map(h=>h.uid)})
    if(!opening.ok)throw Error(opening.reason)
    b=playBattle(opening.state,policy)
    runs.push({profile:p.name,stage:s.id,seed,policy,winner:b.winner,cardCount:cards.length,mode:'shuffled'})
   }
   for(const policy of ['pressure','control'] as const){
    let b=campaignBattle(p.roster,s.id,progress,p.focus,false,true,undefined,true)
    const opening=dispatch(catalog,b,{kind:'mulligan',side:0,uids:b.sides[0].hand.filter(h=>catalog[h.card].mana>=4).map(h=>h.uid)})
    if(!opening.ok)throw Error(opening.reason)
    b=playBattle(opening.state,policy)
    runs.push({profile:p.name,stage:s.id,seed:s.seed,policy,winner:b.winner,cardCount:cards.length,mode:'automatic'})
   }
  }
  console.log(p.name, cards.length, runs.filter(r=>r.profile===p.name&&r.mode==='shuffled'&&r.winner===0).length+'/24',runs.filter(r=>r.profile===p.name&&r.mode==='automatic'&&r.winner===0).length+'/8 automatic')
 }
 writeFileSync(output,JSON.stringify(runs))
}
