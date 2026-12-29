import {other,slots,type Effect,type Battle,type Catalog,type Side,type Slot,type Target,type Unit,type CardId} from './model'
import {unitAt,unitTargets,vacant} from './targets'
export interface EffectContext {
 state:Battle;catalog:Catalog;side:Side;source?:Unit;target?:Target;playedSchool?:'ice'|'fire'
 damage:(target:Target,amount:number)=>void
 summon:(side:Side,id:CardId,slot:Slot)=>Unit
 freeze:(target:Target)=>void
 choose:(count:number)=>number
}
export type EffectHandler<K extends Effect['kind']>=(ctx:EffectContext,effect:Extract<Effect,{kind:K}>)=>void
const handlers:{[K in Effect['kind']]:EffectHandler<K>}={
 freeze:({target,freeze})=>{if(target)freeze(target)},
 damage:({state,target,damage},e)=>{
  if(!target)return
  const frozen=!!unitAt(state,target)?.frozenUntil
  const adjacent=target.kind==='unit'&&e.neighbors&&frozen?slots.filter(s=>Math.floor(s/4)===Math.floor(target.slot/4)&&Math.abs(s-target.slot)===1):[]
  damage(target,frozen?(e.frozenAmount??e.amount):e.amount)
  for(const slot of adjacent)damage({kind:'unit',side:target.side,slot},e.amount)
 },
 freezeOrDamage:({state,target,damage,freeze},e)=>{if(target){if(unitAt(state,target)?.frozenUntil)damage(target,e.amount);else freeze(target)}},
 rowFreeze:({state,target,damage,freeze},e)=>{
  if(target?.kind!=='row')return
  for(const slot of slots.filter(s=>Math.floor(s/4)===target.row)){
   const t:Target={kind:'unit',side:target.side,slot}
   if(unitAt(state,t)){damage(t,e.amount);freeze(t)}
  }
 },
 summonIfFrozen:({state,side,summon},e)=>{
  const slot=vacant(state,side)
  if(slot!==undefined&&state.sides[other(side)].board.some(u=>u&&u.health>0&&u.frozenUntil))summon(side,e.card,slot)
 },
 buffAttack:({source,state,side},e)=>{
  if(!source||source.health<=0)return
  if(e.temporary)source.tempAttack+=e.amount;else source.attack+=e.amount
  state.events.push({type:'buff',side,card:source.card,amount:e.amount})
 },
 increaseMana:({state,side},e)=>{const f=state.sides[side];f.maxMana=Math.min(10,f.maxMana+e.amount)},
 bounce:({state,target,catalog})=>{
  if(target?.kind!=='unit')return
  const v=unitAt(state,target);if(!v)return
  const f=state.sides[target.side];f.board[target.slot]=null
  if(f.hand.length<10)f.hand.push({uid:state.nextId++,card:v.card})
  else if(catalog[v.card]?.type==='unit')f.grave.push(v.card)
  state.events.push({type:'bounce',side:target.side,card:v.card,target})
 },
 revive:({state,catalog,side,summon,choose})=>{
  const f=state.sides[side],slot=vacant(state,side)
  const eligible=f.grave.map((id,i)=>({id,i})).filter(({id})=>catalog[id]?.type==='unit')
  if(slot===undefined||!eligible.length)return
  const pick=eligible[choose(eligible.length)];f.grave.splice(pick.i,1);summon(side,pick.id,slot)
 },
 fireSweep:({state,side,playedSchool,damage},e)=>{
  if(playedSchool!=='fire')return
  for(const t of [...unitTargets(state,other(side)),{kind:'hero',side:other(side)} as const])damage(t,e.amount)
 }
}
export function applyEffect(ctx:EffectContext,effect:Effect){
 // Discriminant and handler share the same registry key.
 const run=handlers[effect.kind] as (ctx:EffectContext,effect:Effect)=>void
 run(ctx,effect)
}
