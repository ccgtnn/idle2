import {stat, talent} from './tree'
import {boostOf} from './ascent'
import {foes, helper} from './floors'
import {type Battle, alive, enemyMax} from './combatState'
export function hit(s:Battle,amount:number){
 if(!amount||!alive(s))return s
 if(s.rank)amount=Math.round(amount*(100+boostOf(s.rank))/100)
 if(s.targetAdd){
  const add=Math.max(0,s.add-amount)
  return {...s,add,targetAdd:add>0}
 }
 const f=foes[s.round]
 if(f.king)amount=Math.round(amount*(100+stat(s.build,'boss'))/100)
 const blocked=Math.min(amount-Math.floor(amount*stat(s.build,'pierce')/100),s.ward)
 let enemy=Math.max(0,s.enemy-amount+blocked)
 if(!f.king&&enemy<=enemyMax(s)/10&&enemy<s.enemy&&talent(s.build,0))enemy=0
 const summon=f.king&&!s.summoned&&enemy<=enemyMax(s)/2&&enemy>0
 const add=summon?helper.hp:s.add
 return {...s,enemy,ward:s.ward-blocked,add,summoned:s.summoned||!!summon,targetAdd:!enemy&&!!add}
}
