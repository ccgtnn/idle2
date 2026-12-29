import type {Farm} from './farm-state'
import {missions} from './journey'
import {seasonTicks,seasonMetrics,seasonPrize,emptySeasonMetrics} from './calendar'
import {obj,int,exact,arr,allInt,type SaveRoot} from './save-checks'

// Only fully earned, ordered journey/season receipts may be restored.
const metricKeys=Object.keys(emptySeasonMetrics())
export function validateProgress(v:SaveRoot){
 if(!arr(v.milestones,missions.length)||!v.milestones.every((r,i)=>obj(r)&&exact(r,['id','coins','tick'])&&r.id===missions[i].id&&r.coins===missions[i].coins&&int(r.tick,0,v.tick as number)))return false
 if(!obj(v.calendar)||!exact(v.calendar,['index','tier','baseline','receipts'])||v.calendar.index!==Math.floor(v.tick/seasonTicks)||
  !int(v.calendar.tier,0,2)||!obj(v.calendar.baseline)||!exact(v.calendar.baseline,metricKeys)||!allInt(v.calendar.baseline,metricKeys)||!arr(v.calendar.receipts,30000))return false
 const s=v as unknown as Farm
 const metrics=seasonMetrics(s)
 if(Object.keys(metrics).some(k=>s.calendar.baseline[k as keyof typeof metrics]>metrics[k as keyof typeof metrics]))return false
 let index=-1
 for(const r of s.calendar.receipts){
  if(!obj(r)||!exact(r,['index','tier','coins','tick'])||!int(r.index,index+1,s.calendar.index)||!int(r.tier,0,2)||r.coins!==seasonPrize(r.index,r.tier)||
   !int(r.tick,r.index*seasonTicks,Math.min(s.tick,(r.index+1)*seasonTicks-1)))return false
  index=r.index
 }
 return true
}
