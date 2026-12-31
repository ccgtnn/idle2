// Pure adapter from a resolved command to a bounded presentation timeline.
// Times are milliseconds from launch. None of these values participate in dispatch.
import {slots,type BattleStep,type Card,type Catalog} from '../model'
import {heroPowers} from '../hero'
import {targetKey} from '../presentation'

export type Tint='ice'|'flame'|'gold'|'grove'|'violet'|'blight'|'steel'
export type Shot='pearl'|'lance'|'squall'|'ember'|'recall'|'heal'
type Style={tint:Tint;shot?:Shot}
const signature:Record<string,Style>={
 'sonic-wave':{tint:'violet',shot:'squall'},'deep-chorus':{tint:'violet',shot:'squall'},'chain-spark':{tint:'ice',shot:'lance'},'storm-pulse':{tint:'ice',shot:'squall'},'spark-droplet':{tint:'ice',shot:'pearl'},'wing-dive':{tint:'grove',shot:'lance'},'feather-storm':{tint:'grove',shot:'squall'},
 'ice-bead':{tint:'ice',shot:'pearl'},'ice-crack':{tint:'ice',shot:'lance'},
 'white-night':{tint:'ice',shot:'squall'},'ice-elemental':{tint:'ice'},
 'frost-lord':{tint:'ice',shot:'lance'},ssr46:{tint:'ice',shot:'squall'},
 'polar-current':{tint:'ice',shot:'squall'},'salt-frost':{tint:'ice',shot:'pearl'},
 ssr23:{tint:'grove'},ssr44:{tint:'flame',shot:'ember'},
 ssr45:{tint:'violet'},cel:{tint:'violet',shot:'recall'}
}
function style(c:Card|undefined,enemy:boolean):Style{
 if(c&&signature[c.id])return signature[c.id]
 if(c?.school==='ice')return {tint:'ice',shot:'pearl'}
 if(c?.school==='fire')return {tint:'flame',shot:'ember'}
 if(c?.school==='nature')return {tint:'grove'}
 if(c?.school==='water')return {tint:'ice',shot:c.type==='spell'?'heal':undefined}
 if(c?.school==='arcane'||c?.school==='shadow')return {tint:'violet',shot:c.type==='spell'?'recall':undefined}
 if(c?.school==='steel')return {tint:'steel'}
 return {tint:enemy?'blight':'gold'}
}
export interface Cue{
 kind:'wardBreak'|'poison'|'summon'|'impact'|'freeze'|'thaw'|'death'|'bounce'|'buff'|'mana'|'heal'|'weaponBreak'|'heroFracture'|'heroVictory'|'secretArmed'|'secretReveal'
 at:string;start:number;duration:number;tint:Tint
 amount?:number;armor?:number;healthGain?:number;durabilityGain?:number;legendary?:boolean;to?:string;card?:string;name?:string
}
export interface Route{
 kind:Shot|'strike';from:string;to:string;start:number;contact:number;tint:Tint
}
export interface Plan{
 route?:Route;cues:Cue[];commit:number;unlock:number;end:number;seed:number
}
export function planFx(catalog:Catalog,{before,after,command:a}:BattleStep):Plan{
 const cues:Cue[]=[]
 const side=a.side
 const source=a.kind==='play'?before.sides[side].hand.find(h=>h.uid===a.hand)?.card:
  a.kind==='attack'?before.sides[side].board[a.slot]?.card:undefined
 const card=source?catalog[source]:undefined
 const power=a.kind==='heroPower'?heroPowers[before.sides[side].power]:undefined
 const {tint,shot}:Style=power?(power.kind==='heal'?{tint:'grove',shot:'heal'}:power.kind==='freeze'?{tint:'ice',shot:'pearl'}:power.kind==='armor'?{tint:'steel'}:power.kind==='summon'?{tint:'violet'}:power.kind==='poison'?{tint:'grove'}:power.kind==='handbuff'?{tint:'grove'}:power.kind==='sacrifice'?{tint:'violet',shot:'recall'}:power.kind==='sweep'||power.id==='order-brand'?{tint:'violet',shot:'recall'}:{tint:'flame',shot:'ember'}):style(card,side===1)
 const deploy=a.kind==='play'&&a.slot!==undefined
 const legend=card?.rarity==='legendary'
 const origin=deploy||a.kind==='attack'?'unit-'+side+'-'+a.slot:'hero-'+side
 let route:Route|undefined
 const trapInterrupted=a.kind==='attack'&&a.target.kind==='hero'&&after.events.some(e=>e.type==='secretReveal')&&after.sides[side].board[a.slot]?.uid!==before.sides[side].board[a.slot]?.uid&&!after.events.some(e=>e.type==='damage'&&e.target?.kind==='hero'&&e.target.side===a.target.side)
 if((a.kind==='attack'||a.kind==='heroAttack')&&!trapInterrupted){
  route={kind:'strike',from:origin,to:targetKey(a.target),start:0,contact:188,tint}
 }else if(a.kind==='heroPower'&&shot){
  route={kind:shot,from:'power-'+side,to:targetKey(a.target),start:65,contact:shot==='heal'?360:380,tint}
 }else if(a.kind==='play'&&a.target&&shot){
  const start=deploy?(legend?235:140):76
  const duration=shot==='squall'?380:shot==='lance'?270:shot==='ember'?375:330
  route={kind:shot,from:origin,to:targetKey(a.target),start,contact:start+duration,tint}
 }
 const commit=route?.contact??(deploy?(legend?245:115):0)
 for(const e of after.events){
  const id=e.target?targetKey(e.target):undefined
  if(e.type==='buff'){
   // Current combat buffs always belong to one of the two combatants.
   const at=id??(e.side===side?origin:route?.to)
   if(at)cues.push({kind:'buff',at,tint:'gold',start:commit+100,duration:570,amount:e.amount,healthGain:e.healthGain})
   continue
  }
  if(e.type==='handBuff'){
   cues.push({kind:'buff',at:e.side===0?'hand-0':'hero-1',start:commit,duration:670,tint:'grove',amount:e.amount,healthGain:e.healthGain})
   continue
  }
  if(!id)continue
  const unit=e.target?.kind==='unit'?before.sides[e.side].board[e.target.slot]:null
  const frozen=!!unit?.frozenUntil
  switch(e.type){
   case 'weaken':cues.push({kind:'buff',at:id,start:commit,duration:570,tint:'violet',amount:-(e.amount??0)});break
   case 'ward':cues.push({kind:'buff',at:id,start:commit,duration:680,tint:'gold'});break
   case 'wardBreak':cues.push({kind:'wardBreak',at:id,start:commit,duration:570,tint:'gold'});break
   case 'restoreMana':{
    const prev=cues.find(c=>c.kind==='mana'&&c.to==='mana-'+e.side)
    if(prev)prev.amount=(prev.amount??0)+(e.amount??0)
    else cues.push({kind:'mana',at:origin,to:'mana-'+e.side,amount:e.amount,start:commit,duration:640,tint:'ice'})
    break
   }
   case 'poison':cues.push({kind:'poison',at:id,start:commit,duration:580,tint:'grove'});break
   case 'summon':{
    const summoned=e.card?catalog[e.card]:undefined
    const rare=summoned?.rarity==='legendary'
    cues.push({kind:'summon',at:id,legendary:rare,tint:style(summoned,e.side===1).tint,
     start:deploy&&origin===id?0:commit,duration:rare?880:570})
    break
   }
   case 'armorLoss':
   case 'damage':{
    const absorbed=e.type==='armorLoss'?(e.amount??0):(e.absorbed??0)
    const previous=cues.find(c=>c.kind==='impact'&&c.at===id)
    if(previous){previous.amount=(previous.amount??0)+(e.amount??0)-absorbed;previous.armor=(previous.armor??0)+absorbed}
    else cues.push({kind:'impact',at:id,start:commit,duration:575,
     tint:after.events.some(x=>x.type==='poisonTick'&&x.target&&targetKey(x.target)===id)?'grove':frozen?'ice':a.kind==='attack'||a.kind==='heroAttack'?'gold':tint,amount:(e.amount??0)-absorbed,armor:absorbed})
    break
   }
   case 'secretArmed':if(!cues.some(c=>c.kind==='secretArmed'&&c.at===id))cues.push({kind:'secretArmed',at:id,start:commit,duration:520,tint:'violet'});break
   case 'secretReveal':cues.push({kind:'secretReveal',at:id,start:Math.max(0,commit-90),duration:1080,tint:'violet',card:e.card,name:catalog[e.card??'']?.name});break
   case 'weaponBuff':cues.push({kind:'buff',at:'weapon-'+e.side,start:commit,duration:570,tint:'steel',amount:e.amount,durabilityGain:e.durabilityGain});break
   case 'equip':cues.push({kind:'summon',at:'weapon-'+e.side,start:commit,duration:540,tint:'steel'});break
   case 'armor':cues.push({kind:'buff',at:id,start:commit,duration:570,tint:'steel',armor:e.amount});break
   case 'extraAttack':cues.push({kind:'buff',at:id,start:commit,duration:450,tint:'gold'});break
   case 'heal':cues.push({kind:'heal',at:id,start:commit,duration:720,tint:'grove',amount:e.amount});break
   case 'weaponBreak':cues.push({kind:'weaponBreak',at:'weapon-'+e.side,start:commit,duration:510,tint:'steel'});break
   case 'freeze':cues.push({kind:'freeze',at:id,start:commit,duration:625,tint:'ice'});break
   case 'death':cues.push({kind:'death',at:id,start:commit,duration:560,tint:after.events.some(x=>x.type==='sacrifice'&&x.target&&targetKey(x.target)===id)?'violet':frozen||tint==='ice'?'ice':tint==='flame'?'flame':'violet'});break
   case 'move':{if(e.from)cues.push({kind:'buff',at:targetKey(e.from),start:Math.max(0,commit-120),duration:360,tint:'ice'});cues.push({kind:'buff',at:id,start:commit,duration:570,tint:'ice'});break}
   case 'bounce':cues.push({kind:'bounce',at:id,to:'hero-'+e.side,start:commit,duration:460,tint:'violet'});break
  }
 }
 if(a.kind==='end'){
  for(const slot of slots){
   const old=before.sides[side].board[slot],unit=after.sides[side].board[slot]
   if(old?.frozenUntil&&old.uid===unit?.uid&&!unit.frozenUntil){
    cues.push({kind:'thaw',at:'unit-'+side+'-'+slot,start:0,duration:480,tint:'ice'})
   }
  }
 }
 if(a.kind==='play'){
  const gain=after.sides[side].maxMana-before.sides[side].maxMana
  if(gain>0)cues.push({kind:'mana',at:origin,to:'mana-'+side,amount:gain,start:commit,duration:640,tint:'grove'})
 }
 // A terminal transition owns the last beats. Concession is not a death;
 // simultaneous fatal damage fractures both portraits without a winner aura.
 const terminal=before.winner===null&&after.winner!==null
 if(terminal){
  let fatal=false
  for(const s of [0,1] as const)if(after.sides[s].health<=0){
   fatal=true;cues.push({kind:'heroFracture',at:'hero-'+s,start:commit,duration:1390,tint:'gold'})
  }
  if(after.winner!=='draw')cues.push({kind:'heroVictory',at:'hero-'+after.winner,start:commit+(fatal?700:0),duration:1560,tint:'gold'})
 }
 const end=cues.reduce((n,c)=>Math.max(n,c.start+c.duration),route?commit+430:commit)
 // A fading tail never holds the next command hostage.
 const reactionEnd=cues.reduce((n,c)=>c.kind==='secretReveal'?Math.max(n,c.start+690):n,0)
 const unlock=terminal?end:Math.min(end,Math.max(reactionEnd,commit+(a.kind==='attack'||a.kind==='heroAttack'?215:legend?320:deploy?235:245)))
 return {route,cues,commit,unlock,end,seed:after.revision}
}
