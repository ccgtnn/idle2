import {other,slots,type Effect,type Battle,type Catalog,type Side,type Slot,type Target,type Unit,type CardId,type School} from './model'
import {unitAt,unitTargets,vacant} from './targets'
import {armSecret,canArmSecret,secretLimit} from './secrets'
export interface EffectContext {
 state:Battle;catalog:Catalog;side:Side;source?:Unit;target?:Target;playedSchool?:School
 damage:(target:Target,amount:number,bypassWard?:boolean)=>void
 heal:(target:Target,amount:number)=>void
 draw:()=>void
 summon:(side:Side,id:CardId,slot:Slot)=>Unit
 freeze:(target:Target)=>void
 choose:(count:number)=>number
}
export type EffectHandler<K extends Effect['kind']>=(ctx:EffectContext,effect:Extract<Effect,{kind:K}>)=>void
const isTotem=(catalog:Catalog,u:Unit)=>{const card=catalog[u.card];return card?.type==='unit'&&card.tribe==='totem'}
const sourceTarget=(ctx:EffectContext):Target|undefined=>{
 const slot=slots.find(s=>ctx.state.sides[ctx.side].board[s]?.uid===ctx.source?.uid&&ctx.source)
 return slot===undefined?undefined:{kind:'unit',side:ctx.side,slot}
}
function summonMany(ctx:EffectContext,id:CardId,count:number){
 for(let i=0;i<count;i++){const slot=vacant(ctx.state,ctx.side);if(slot===undefined)break;ctx.summon(ctx.side,id,slot)}
}
export const poisonCap=5
// Shared capped scaling effects; board/turn state, never hidden information.
function scaledDamage(ctx:EffectContext,scope:'target'|'row'|'enemyUnits',amount:number){
 const {state,side,target,damage}=ctx
 const targets=scope==='target'?(target?[target]:[]):unitTargets(state,other(side)).filter(t=>scope==='enemyUnits'||target?.kind==='row'&&t.kind==='unit'&&Math.floor(t.slot/4)===target.row)
 for(const t of targets)if(t.side===other(side)&&(t.kind==='hero'||(unitAt(state,t)?.health??0)>0))damage(t,amount)
}
const wounded=(unit:Unit)=>unit.health<unit.maxHealth
function enemyUnits(ctx:EffectContext,scope:'row'|'target'|'enemyUnits'|'randomWeak'){
 const {state,side,target}=ctx,enemy=other(side)
 const eligible=unitTargets(state,enemy).filter(t=>(unitAt(state,t)?.health??0)>0)
 if(scope==='target')return target?.kind==='unit'&&target.side===enemy&&eligible.some(t=>t.kind==='unit'&&t.slot===target.slot)?[target]:[]
 if(scope==='row')return eligible.filter(t=>target?.kind==='row'&&target.side===enemy&&t.kind==='unit'&&Math.floor(t.slot/4)===target.row)
 return eligible
}
const handlers:{[K in Effect['kind']]:EffectHandler<K>}={
 weaken:(ctx,e)=>{
  for(const t of enemyUnits(ctx,e.scope)){
   const u=unitAt(ctx.state,t)!,before=u.attack
   u.attack=Math.max(0,before-e.amount)
   if(u.attack<before)ctx.state.events.push({type:'weaken',side:t.side,target:t,card:u.card,amount:before-u.attack})
  }
 },
 weakDamage:(ctx,e)=>{
  let eligible=enemyUnits(ctx,e.scope).filter(t=>{const u=unitAt(ctx.state,t)!;return u.attack+u.tempAttack<=e.maxAttack})
  if(e.scope==='randomWeak')eligible=eligible.length?[eligible[ctx.choose(eligible.length)]]:[]
  for(const t of eligible)ctx.damage(t,e.amount)
 },
 grantWard:(ctx,e)=>{
  const {state,side,target}=ctx,source=sourceTarget(ctx)
  let eligible=(e.scope==='target'?(target?[target]:[]):e.scope==='source'?(source?[source]:[]):unitTargets(state,side)).filter(t=>{
   const u=unitAt(state,t)
   return t.side===side&&u&&u.health>0&&!u.ward&&(!e.woundedOnly||wounded(u))
  })
  if(e.scope==='randomAlly'){
   const selected:Target[]=[]
   for(let i=0;i<(e.count??1)&&eligible.length;i++)selected.push(...eligible.splice(eligible.length===1?0:ctx.choose(eligible.length),1))
   eligible=selected
  }
  for(const t of eligible){const u=unitAt(state,t)!;u.ward=true;state.events.push({type:'ward',side,card:u.card,target:t})}
 },
 restoreMana:({state,side},e)=>{
  const f=state.sides[side],gain=Math.min(e.amount,Math.max(0,f.maxMana-f.mana))
  if(gain>0){f.mana+=gain;state.events.push({type:'restoreMana',side,target:{kind:'hero',side},amount:gain})}
 },
 woundedDamage:({state,side,target,damage,choose},e)=>{
  let eligible=unitTargets(state,other(side)).filter(t=>(unitAt(state,t)?.health??0)>0)
  if(e.scope==='target')eligible=target?.kind==='unit'&&target.side===other(side)&&eligible.some(t=>t.kind==='unit'&&t.slot===target.slot)?[target]:[]
  if(e.scope==='row')eligible=eligible.filter(t=>target?.kind==='row'&&target.side===other(side)&&t.kind==='unit'&&Math.floor(t.slot/4)===target.row)
  if(e.scope==='randomWounded'){
   eligible=eligible.filter(t=>wounded(unitAt(state,t)!))
   eligible=eligible.length?[eligible[choose(eligible.length)]]:[]
  }
  for(const t of eligible){const u=unitAt(state,t)!;const amount=wounded(u)?e.wounded:e.base;if(amount>0)damage(t,amount)}
 },
 executeWounded:({state,side,target,damage},e)=>{
  const u=unitAt(state,target)
  if(target?.side===other(side)&&u&&u.health>0){
   const execute=wounded(u)&&u.health<=e.threshold
   damage(target,execute?u.health+u.armor:e.otherwise,execute)
  }
 },
 counterDamage:(ctx,e)=>{
  const {target,state,side}=ctx
  if(target?.side===other(side)&&(target.kind==='hero'?state.sides[target.side].health>0:(unitAt(state,target)?.health??0)>0))ctx.damage(target,e.amount)
 },
 relocate:(ctx,e)=>{
  const {state,side,target}=ctx
  if(target?.kind!=='unit'||target.side!==side)return
  const u=unitAt(state,target);if(!u||u.health<=0)return
  const board=state.sides[side].board,opposite=(target.slot^4) as Slot,row=Math.floor(opposite/4)
  const slot=!board[opposite]?opposite:slots.find(s=>Math.floor(s/4)===row&&!board[s])
  if(slot===undefined)return
  board[target.slot]=null;board[slot]=u
  const dest:Target={kind:'unit',side,slot}
  state.events.push({type:'move',side,card:u.card,from:target,target:dest})
  if(e.then)applyEffect({...ctx,target:dest},e.then)
 },
 equipWeapon:({state,catalog,side},e)=>{
  const card=catalog[e.card];if(card?.type!=='weapon')return
  state.sides[side].weapon={id:card.id,name:card.name,attack:card.attack,durability:card.durability,art:card.art}
  state.events.push({type:'equip',side,card:card.id,target:{kind:'hero',side}})
 },
 temperWeapon:({state,side},e)=>{
  const w=state.sides[side].weapon;if(!w)return
  const attack=e.attack??0,durability=e.durability??0
  w.attack+=attack;w.durability+=durability
  if(attack||durability)state.events.push({type:'weaponBuff',side,card:w.id,amount:attack,durabilityGain:durability,target:{kind:'hero',side}})
 },
 weaponDamage:(ctx,e)=>scaledDamage(ctx,'target',Math.min(e.cap,e.base+(ctx.state.sides[ctx.side].weapon?.attack??0))),
 swarmDamage:(ctx,e)=>scaledDamage(ctx,e.scope,Math.min(e.cap,e.base+ctx.state.sides[ctx.side].board.filter(u=>u&&u.health>0).length)),
 resonanceDamage:(ctx,e)=>scaledDamage(ctx,e.scope,Math.min(e.cap,e.base+ctx.state.sides[ctx.side].spellsThisTurn)),
 freeze:({target,freeze})=>{if(target)freeze(target)},
 poison:({state,side,target},e)=>{
  const enemy=other(side),targets=e.scope==='target'?(target?[target]:[]):unitTargets(state,enemy)
  for(const t of targets){
   const u=unitAt(state,t)
   if(t.side!==enemy||!u||u.health<=0)continue
   const before=u.poison??0,next=Math.min(poisonCap,before+e.amount)
   if(next<=before)continue
   u.poison=next;state.events.push({type:'poison',side:t.side,target:t,card:u.card,amount:next-before})
  }
 },
 totemDamage:({state,catalog,side,target,damage,choose},e)=>{
  const count=state.sides[side].board.filter(u=>u&&u.health>0&&isTotem(catalog,u)).length
  const amount=Math.min(e.cap,e.base+count)
  const eligible=unitTargets(state,other(side)).filter(t=>(unitAt(state,t)?.health??0)>0)
  const t=e.scope==='target'?target:eligible.length?eligible[choose(eligible.length)]:undefined
  if(t?.side===other(side)&&t.kind==='unit'&&(unitAt(state,t)?.health??0)>0&&amount>0)damage(t,amount)
 },
 buffHand:({state,catalog,side,choose},e)=>{
  let eligible=state.sides[side].hand.filter(h=>catalog[h.card]?.type==='unit')
  if(e.scope==='randomUnit'&&eligible.length)eligible=[eligible[eligible.length===1?0:choose(eligible.length)]]
  const attack=e.attack??0,health=e.health??0
  if(!eligible.length||(!attack&&!health))return
  for(const h of eligible){if(attack)h.attackBonus=(h.attackBonus??0)+attack;if(health)h.healthBonus=(h.healthBonus??0)+health}
  state.events.push({type:'handBuff',side,amount:attack,healthGain:health,count:eligible.length})
 },
 sacrifice:(ctx,e)=>{
  const {state,side,source,target}=ctx
  const candidates=unitTargets(state,side).filter(t=>{const u=unitAt(state,t);return u&&u.health>0&&u.uid!==source?.uid})
  const selected=e.scope==='target'?(target&&candidates.find(t=>t.kind==='unit'&&target.kind==='unit'&&t.side===target.side&&t.slot===target.slot)):candidates.sort((a,b)=>unitAt(state,a)!.health-unitAt(state,b)!.health)[0]
  const u=unitAt(state,selected)
  if(!u||!selected)return
  u.health=0;u.sacrificed=true;state.events.push({type:'sacrifice',side,card:u.card,target:selected})
  if(e.then)applyEffect(ctx,e.then)
 },
 ifUnique:(ctx,e)=>{if(ctx.state.sides[ctx.side].uniqueDeck)applyEffect(ctx,e.then)},
 cultistDamage:({state,side,target,damage},e)=>{
  const amount=Math.min(e.cap,e.base+Math.floor(state.sides[side].cultistsFallen/e.step))
  const enemy=other(side)
  const targets:Target[]=e.scope==='target'?(target?[target]:[]):e.scope==='hero'?[{kind:'hero',side:enemy}]:unitTargets(state,enemy)
  for(const t of targets)if(t.side===enemy&&(t.kind==='hero'||(unitAt(state,t)?.health??0)>0))damage(t,amount)
 },
 armorDamage:({state,side,target,damage,choose},e)=>{
  const amount=Math.min(e.cap,e.base+Math.floor(state.sides[side].armor/e.step))
  const eligible=unitTargets(state,other(side)).filter(t=>(unitAt(state,t)?.health??0)>0)
  const t=e.scope==='target'?target:eligible.length?eligible[choose(eligible.length)]:undefined
  if(t?.kind==='unit'&&t.side===other(side)&&(unitAt(state,t)?.health??0)>0)damage(t,amount)
 },
 healAllies:({state,side,heal},e)=>{for(const t of unitTargets(state,side))if((unitAt(state,t)?.health??0)>0)heal(t,e.amount)},
 armSecrets:({state,catalog,side,choose},e)=>{
  const pool=[...new Set(e.cards)].filter(id=>canArmSecret(catalog,state.sides[side],id))
  for(let i=0;i<e.count&&pool.length&&state.sides[side].secrets.length<secretLimit;i++){
   const [id]=pool.splice(pool.length===1?0:choose(pool.length),1)
   if(!armSecret(catalog,state,side,id))break
  }
 },
 damage:({state,target,damage},e)=>{
  if(!target)return
  const unit=unitAt(state,target),frozen=!!unit?.frozenUntil
  const adjacent=target.kind==='unit'&&e.neighbors&&frozen?slots.filter(s=>Math.floor(s/4)===Math.floor(target.slot/4)&&Math.abs(s-target.slot)===1):[]
  damage(target,frozen&&e.frozenAmount!==undefined?e.frozenAmount:unit?.poison&&e.poisonedAmount!==undefined?e.poisonedAmount:e.amount)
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
  const targets=e.scope==='enemyHero'?[]:unitTargets(state,enemy).filter(t=>e.scope!=='row'||target?.kind==='row'&&t.kind==='unit'&&Math.floor(t.slot/4)===target.row)
  if(e.scope==='enemies'||e.scope==='enemyHero')targets.push({kind:'hero',side:enemy})
  for(const t of targets){
   const u=unitAt(state,t),frozen=!!u?.frozenUntil
   if(u&&u.health<=0||e.frozenOnly&&!frozen||e.poisonedOnly&&!u?.poison)continue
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
  const {state,side,source,target,catalog}=ctx
  if(e.minMana!==undefined&&state.sides[side].maxMana<e.minMana)return
  const own=sourceTarget(ctx)
  const targets=e.scope==='target'?(target?[target]:[]):e.scope==='source'?(own?[own]:[]):e.scope==='hero'?[{kind:'hero',side} as const]:unitTargets(state,side).filter(t=>{const u=unitAt(state,t)!,card=catalog[u.card]
   if((e.scope==='otherAllies'||e.scope==='otherSourceRow')&&u.uid===source?.uid)return false
   if(e.scope==='totems'&&!isTotem(catalog,u))return false
   if(e.scope==='tribe'&&(!e.tribe||card?.type!=='unit'||card.tribe!==e.tribe))return false
   if(e.scope==='targetRow')return target?.kind==='unit'&&target.side===side&&t.kind==='unit'&&Math.floor(t.slot/4)===Math.floor(target.slot/4)
   if(e.scope==='otherSourceRow')return own?.kind==='unit'&&t.kind==='unit'&&Math.floor(t.slot/4)===Math.floor(own.slot/4)
   return true})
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
 heal:(ctx,e)=>{const t=e.hero?{kind:'hero',side:ctx.side} as const:e.source?sourceTarget(ctx):ctx.target;if(t)ctx.heal(t,e.amount)},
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
