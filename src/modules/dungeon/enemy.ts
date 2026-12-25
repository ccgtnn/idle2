import {maxHp} from './tree'
import {defend, revive} from './strikes'
import {value} from './perks'
import {foes, helper} from './floors'
import {ageSeries} from './series'
import {type Battle, chargeAfter, alive, enemyMax} from './combatState'
export function damage(s:Battle){
 const pattern=foes[s.round].hits
 return pattern[s.strikes%pattern.length]+(s.rule==='vein'?2:s.venom?8:s.spores)
}
export function switchTarget(s:Battle){
 return s.add&&s.enemy?{...s,targetAdd:!s.targetAdd}:s
}
export function tick(s:Battle,ms:number,boardBusy=false){
 if(!s.hp||!alive(s)||!Number.isFinite(ms)||ms<=0)return s
 const f=foes[s.round],next={...s}
 if(!boardBusy)ageSeries(next,ms)
 function hurt(amount:number){
  amount=defend(next,amount)
  const blocked=Math.min(amount,next.armor)
  if(blocked)next.charge=chargeAfter(next,value(s.perks,'block'))
  next.armor-=blocked
  next.hp=Math.max(0,next.hp-amount+blocked)
  const pct=revive(next)
  if(pct){next.revived=true;next.hp=Math.ceil(maxHp(s.build)*pct/100)}
 }
 while(ms>0&&next.hp){
  if(next.freeze>0){
   const pause=Math.min(ms,next.freeze,next.remaining)
   next.freeze-=pause;ms-=pause;next.remaining-=pause
   if(!next.remaining)next.hp=0
   continue
  }
  const a=next.enemy?f.period-next.elapsed:Infinity
  const b=next.add?helper.period-next.addTime:Infinity
  const dt=Math.min(ms,a,b,next.remaining)
  ms-=dt;next.remaining-=dt
  if(next.enemy)next.elapsed+=dt
  if(next.add)next.addTime+=dt
  if(!next.remaining){next.hp=0;break}
  if(dt===a){
   hurt(damage(next));next.strikes++;next.elapsed=0
   if(s.rule==='venom')next.venom=next.strikes%2===0
   if(s.rule==='shell'&&next.strikes%3===0)next.ward=16
   if(s.rule==='spores')next.spores=Math.min(5,next.spores+1)
   if(s.rule==='bloom')next.enemy=Math.min(enemyMax(s),next.enemy+4)
   if(f.guard&&next.strikes%2===0)next.ward=12
   if(f.thief){
    const stolen=Math.min(3,next.gold-next.banked)
    next.gold-=stolen;next.stolen+=stolen
   }
  }
  if(dt===b&&next.hp){hurt(helper.hits[0]);next.addStrikes++;next.addTime=0}
 }
 return next
}
