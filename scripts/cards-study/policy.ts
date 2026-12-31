// A transparent probe, not a runtime AI. Uses real dispatch to score candidate
// transitions, including seeded outcomes, so the numbers are diagnostic only.
import {attackTargets,aims,dispatch,heroAttackTargets,heroPowerTargets,slots,trainingOpponentSteps,validate,type Battle,type BattleStep,type Catalog,type Command,type Slot,type Target} from '../../src/modules/cards/index'
import {CardTrace} from './metrics'
export type Policy='pressure'|'control'
export function positionValue(c:Catalog,b:Battle,policy:Policy){
 const side=(i:0|1)=>{
  const f=b.sides[i]
  const board=f.board.reduce((sum,u)=>{
   if(!u)return sum
   const card=c[u.card],taunt=card.type==='unit'&&card.taunt ? .65 : 0
   return sum+1.25+u.attack*1.1+u.health*.65+u.armor*.45+(u.ward?1.15:0)+taunt-(u.frozenUntil?u.attack*.65:0)-Math.min(u.health, u.poison??0)*.55+u.tempAttack*.35+(u.canAttack ? .3 : 0)
  },0)
  const hand=f.hand.length*.85+(i===0?f.hand.reduce((s,h)=>s+(h.attackBonus??0)*.65+(h.healthBonus??0)*.42,0):0)
  return board+(f.weapon?f.weapon.attack*Math.sqrt(f.weapon.durability):0)+hand+(i===0?f.secrets.reduce((value,id)=>value+1.65+c[id].mana*.28,0):f.secrets.length*2.2)+f.mana*.20+f.maxMana*1.25+Math.min(f.cultistsFallen,8)*.12
 }
 const me=b.sides[0],enemy=b.sides[1]
 return side(0)-side(1)+(me.health+me.armor)*(policy==='control'?.75:.45)-(enemy.health+enemy.armor)*(policy==='pressure'?1.3:.6)
}
function rank(c:Catalog,b:Battle,policy:Policy){return b.winner===0?1e6:b.winner===1?-1e6:b.winner==='draw'?-100:positionValue(c,b,policy)}
export function playCommands(c:Catalog,b:Battle):Command[]{
 const f=b.sides[0],plays:Command[]=[]
 // One empty slot in each of the two rows, plus the last empty slot in
 // each row for adjacency/row-based effects. No duplicates.
 const vacancies=[slots.slice(0,4),slots.slice(4)].flatMap(row=>{
  const free=row.filter(s=>!f.board[s]);return free.length?[...new Set([free[0],free.at(-1)!])]:[]
 })
 for(const h of f.hand){
  const card=c[h.card];if(card.mana>f.mana)continue
  const positions:(Slot|undefined)[]=card.type==='unit'?vacancies:[undefined]
  const options=card.aim?aims(b,0,card.aim):[]
  const targets:(Target|undefined)[]=options.length?options:(!card.aim||card.type==='unit')?[undefined]:[]
  for(const slot of positions)for(const target of targets){
   const a:Command={kind:'play',side:0,hand:h.uid,slot,target}
   if(validate(c,b,a)===null)plays.push(a)
  }
 }
 return plays
}
export function playBattle(c:Catalog,initial:Battle,policy:Policy,trace=new CardTrace()){
 let b=initial
 trace.observe(b)
 const accept=(command:Command,after:Battle)=>{
  const cost=command.kind==='play'?c[b.sides[0].hand.find(h=>h.uid===command.hand)!.card].mana:0
  trace.accept({before:b,after,command},positionValue(c,after,policy)-positionValue(c,b,policy),cost)
  b=after
 }
 const choose=(commands:readonly Command[],minimum=0)=>{
  let best=minimum,chosen:BattleStep|undefined
  const original=rank(c,b,policy)
  for(const command of commands){
   const r=dispatch(c,b,command);if(!r.ok)continue
   if(command.kind==='play')trace.offer(command.hand)
   const v=rank(c,r.state,policy)-original
   if(v>best+1e-8){best=v;chosen={before:b,after:r.state,command}}
  }
  if(!chosen)return false
  accept(chosen.command,chosen.after);return true
 }
 for(let round=0;round<40&&b.winner===null;round++){
  for(let k=0;k<35&&b.winner===null;k++){
   if(choose(playCommands(c,b),.12))continue
   const attacks:Command[]=[]
   for(const slot of slots)for(const target of attackTargets(c,b,0,slot))attacks.push({kind:'attack',side:0,slot,target})
   for(const target of heroAttackTargets(c,b,0))attacks.push({kind:'heroAttack',side:0,target})
   if(choose(attacks,.005))continue
   if(choose(heroPowerTargets(b,0).map(target=>({kind:'heroPower',side:0,target})),.001))continue
   break
  }
  if(b.winner!==null)break
  const cmd:Command={kind:'end',side:0},r=dispatch(c,b,cmd)
  if(!r.ok)throw Error(r.reason)
  accept(cmd,r.state)
  for(const step of trainingOpponentSteps(b,true)){trace.accept(step);b=step.after}
 }
 return {battle:b,cards:trace.finish(b)}
}
