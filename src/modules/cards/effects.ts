import {other,slots,type Effect,type Battle,type Catalog,type Side,type Slot,type Target,type Unit,type CardId,type School} from './model'
import {unitAt,unitTargets,vacant} from './targets'
export interface EffectContext {
 state:Battle;catalog:Catalog;side:Side;source?:Unit;target?:Target;playedSchool?:School
 damage:(target:Target,amount:number)=>void
 heal:(target:Target,amount:number)=>void
 draw:()=>void
 summon:(side:Side,id:CardId,slot:Slot)=>Unit
 freeze:(target:Target)=>void
 choose:(count:number)=>number
}
export type EffectHandler<K extends Effect['kind']>=(ctx:EffectContext,effect:Extract<Effect,{kind:K}>)=>void
const sourceTarget=(ctx:EffectContext):Target|undefined=>{
 const slot=slots.find(s=>ctx.state.sides[ctx.side].board[s]?.uid===ctx.source?.uid&&ctx.source)
 return slot===undefined?undefined:{kind:'unit',side:ctx.side,slot}
}
function summonMany(ctx:EffectContext,id:CardId,count:number){
 for(let i=0;i<count;i++){const slot=vacant(ctx.state,ctx.side);if(slot===undefined)break;ctx.summon(ctx.side,id,slot)}
}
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
 damageGroup:({state,side,target,damage,freeze},e)=>{
  const enemy=other(side)
  const targets=unitTargets(state,enemy).filter(t=>e.scope!=='row'||target?.kind==='row'&&t.kind==='unit'&&Math.floor(t.slot/4)===target.row)
  if(e.scope==='enemies')targets.push({kind:'hero',side:enemy})
  for(const t of targets){
   const u=unitAt(state,t),frozen=!!u?.frozenUntil
   if(u&&u.health<=0||e.frozenOnly&&!frozen)continue
   damage(t,frozen?(e.frozenAmount??e.amount):e.amount);if(e.freeze)freeze(t)
  }
 },
 randomDamage:({state,side,damage,choose},e)=>{
  const targets=unitTargets(state,other(side)).filter(t=>unitAt(state,t)!.health>0)
  if(targets.length)damage(targets[choose(targets.length)],e.amount)
 },
 stripArmor:({state,side,target},e)=>{
  const targets=e.scope==='target'?(target?[target]:[]):unitTargets(state,other(side)).filter(t=>e.scope!=='row'||target?.kind==='row'&&t.kind==='unit'&&Math.floor(t.slot/4)===target.row)
  for(const t of targets){
   const v=t.kind==='hero'?state.sides[t.side]:unitAt(state,t)
   if(!v||!v.armor||v.health<=0)continue
   const amount=v.armor;v.armor=0
   state.events.push({type:'armorLoss',side:t.side,target:t,amount})
  }
 },
 summonIfFrozen:(ctx,e)=>{
  if(ctx.state.sides[other(ctx.side)].board.some(u=>u&&u.health>0&&u.frozenUntil))summonMany(ctx,e.card,e.count??1)
 },
 summon:(ctx,e)=>summonMany(ctx,e.card,e.count),
 sequence:(ctx,e)=>{for(const step of e.effects)applyEffect(ctx,step)},
 buffAttack:(ctx,e)=>{
  const {source,state,side}=ctx
  if(!source||source.health<=0)return
  if(e.temporary)source.tempAttack+=e.amount;else source.attack+=e.amount
  state.events.push({type:'buff',side,card:source.card,amount:e.amount,target:sourceTarget(ctx)})
 },
 buffStats:(ctx,e)=>{
  const {state,side,source,target}=ctx
  if(e.minMana!==undefined&&state.sides[side].maxMana<e.minMana)return
  const own=sourceTarget(ctx)
  const targets=e.scope==='target'?(target?[target]:[]):e.scope==='source'?(own?[own]:[]):unitTargets(state,side).filter(t=>e.scope!=='otherAllies'||unitAt(state,t)?.uid!==source?.uid)
  for(const t of targets){
   const u=unitAt(state,t),v=t.kind==='hero'?state.sides[t.side]:u
   if(!v||v.health<=0)continue
   const attack=u?(e.attack??0):0,health=e.health??0,armor=e.armor??0
   if(u)u.attack+=attack
   v.health+=health;v.maxHealth+=health;v.armor+=armor
   if(attack||health)state.events.push({type:'buff',side:t.side,card:u?.card,target:t,amount:attack,healthGain:health})
   if(armor)state.events.push({type:'armor',side:t.side,target:t,amount:armor})
  }
 },
 heal:({side,target,heal},e)=>{const t=e.hero?{kind:'hero',side} as const:target;if(t)heal(t,e.amount)},
 draw:({draw},e)=>{for(let i=0;i<e.count;i++)draw()},
 copyCard:({state,side,target,choose},e)=>{
  const f=state.sides[side];if(f.hand.length>=10)return
  const enemy=state.sides[other(side)]
  const selected=unitAt(state,target)?.card
  const pool=e.from==='target'?(selected?[selected]:[]):e.from==='enemyDeck'?[...enemy.deck]:enemy.hand.map(h=>h.card)
  for(let i=0;i<(e.count??1)&&f.hand.length<10&&pool.length;i++){
   const [id]=pool.splice(e.from==='target'?0:choose(pool.length),1)
   f.hand.push({uid:state.nextId++,card:id,copied:true});state.events.push({type:'copy',side,card:id})
  }
 },
 hunt:(ctx,e)=>{
  const {state,side,source}=ctx
  if(!source||source.health<=0||state.active!==side||source.followupUsed||source.canAttack)return
  source.followupUsed=true;source.canAttack=true;source.heroRestricted=true
  applyEffect(ctx,{kind:'buffAttack',amount:e.amount})
  state.events.push({type:'extraAttack',side,card:source.card,target:sourceTarget(ctx)})
 },
 increaseMana:({state,side},e)=>{
  const f=state.sides[side],previous=f.maxMana;f.maxMana=Math.min(10,f.maxMana+e.amount)
  if(f.maxMana>previous)state.events.push({type:'mana',side,target:{kind:'hero',side},amount:f.maxMana-previous})
 },
 bounce:({state,target,catalog})=>{
  if(target?.kind!=='unit')return
  const v=unitAt(state,target);if(!v)return
  const f=state.sides[target.side];f.board[target.slot]=null
  if(f.hand.length<10)f.hand.push({uid:state.nextId++,card:v.card})
  else if(catalog[v.card]?.type==='unit')f.grave.push(v.card)
  state.events.push({type:'bounce',side:target.side,card:v.card,target})
 },
 revive:({state,catalog,side,summon,choose},e)=>{
  const f=state.sides[side]
  for(let i=0;i<(e.count??1);i++){
   const slot=vacant(state,side)
   const eligible=f.grave.map((id,i)=>({id,i})).filter(({id})=>{const c=catalog[id];return c?.type==='unit'&&!c.token&&(e.maxMana===undefined||c.mana<=e.maxMana)})
   if(slot===undefined||!eligible.length)break
   const pick=eligible[choose(eligible.length)];f.grave.splice(pick.i,1);summon(side,pick.id,slot)
  }
 },
 fireSweep:({state,side,playedSchool,damage},e)=>{
  if(playedSchool!=='fire')return
  for(const t of [...unitTargets(state,other(side)),{kind:'hero',side:other(side)} as const])damage(t,e.amount)
 }
}
export function applyEffect(ctx:EffectContext,effect:Effect){
 const run=handlers[effect.kind] as (ctx:EffectContext,effect:Effect)=>void
 run(ctx,effect)
}
