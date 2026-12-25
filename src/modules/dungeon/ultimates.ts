import {stat, talent, maxHp, roll} from './tree'
import {scale} from './strikes'
import {depths} from './depths'
import {value} from './perks'
import {clawDamage, stasisMs, flowerHp, gravityDamage} from './companions'
import {foes} from './floors'
import {type Battle, chargeAfter, alive, cost} from './combatState'
import {hit} from './damage'
// Resolve one activation as a fixed sequence, without retargeting overkill.
export function ultimate(s:Battle):Battle[]{
 if(s.hero==='solo'||!s.hp||!alive(s)||s.charge<cost||s.round<6)return []
 const casts=s.casts??0
 const free=roll(s.seed,s.round,casts,14,stat(s.build,'free'))
 const steps=activation({...s,casts:casts+1,dodged:0,crits:0},free?0:cost)
 const last=steps.at(-1)!
 if(alive(last)&&last.targetAdd===s.targetAdd&&talent(s.build,2)&&roll(s.seed,s.round,casts,15,20))steps.push(...activation(last,0))
 return steps
}
function activation(s:Battle,fee:number):Battle[]{
 const strike=(f:Battle,v:number)=>hit(f,scale(v,f.build,'spell'))
 const paid={...s,charge:chargeAfter(s,-fee+value(s.perks,'refund')),hp:Math.min(maxHp(s.build),s.hp+value(s.perks,'renew'))}
 const d=s.depths
 if(d&&s.hero==='iskra')return [strike({...paid,depths:{...d,primed:true}},18)]
 if(d&&s.hero==='astra')return [strike({...paid,depths:{...d,reverse:2}},gravityDamage)]
 if(d&&s.hero==='flora'){
  const fresh=depths(s.round,s.seed,foes[s.round].n,s.hero)
  return [strike({...paid,hp:Math.min(maxHp(s.build),paid.hp+flowerHp*d.marks.length),spores:0,venom:undefined,
   depths:{...d,marks:fresh.marks,buds:[]}},12)]
 }
 if(s.hero==='cel')return [strike({...paid,freeze:s.freeze+stasisMs},24)]
 const steps:Battle[]=[]
 let next=paid
 for(let i=0;i<3&&alive(next)&&next.targetAdd===s.targetAdd;i++){
  next=strike(next,clawDamage)
  steps.push(next)
 }
 return steps
}
export function cast(s:Battle){return ultimate(s).at(-1)??s}
