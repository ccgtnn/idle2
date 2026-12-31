import {maxHp} from './tree'
import {tradeAt, raise} from './perks'
import {chamber} from './floors'
import {type Battle, chargeAfter, capacity, alive, cost} from './combatState'
export function room(s:Battle){
 return s.visited||!s.hp||alive(s)?-1:chamber(s.round,s.seed)
}
export function visit(s:Battle,choice:0|1){
 const id=room(s)
 if(id<0||(choice!==0&&choice!==1))return s
 const next={...s,visited:true}
 const trade=tradeAt(id,s.hero==='solo')
 if(trade){
  if(choice===1)next.hp=Math.min(maxHp(s.build),s.hp+12)
  else {
   if(s[trade.currency]<trade.price||(s.perks[trade.id]??0)>=3)return s
   next[trade.currency]-=trade.price
   next.banked=Math.min(next.banked,next.gold)
   next.bankedOre=Math.min(next.bankedOre,next.ore)
   next.perks=raise(s.perks,trade.id)
  }
 }else if(id===0){
  if(choice===0)next.hp=Math.min(maxHp(s.build),s.hp+25)
  else {
   if(s.charge>=cost*capacity(s))return s
   next.charge=chargeAfter(s,cost)
  }
 }else if(id===1){
  if(choice===0)next.gold+=120
  else next.ore+=90
 }else if(choice===0){
  if(s.hp<=10)return s
  next.hp-=10;next.gold+=200
 }else next.hp=Math.min(maxHp(s.build),s.hp+12)
 return next
}
