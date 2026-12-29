import type {FarmEvent} from './events'
import {buildings,products,type Site} from './catalog'
import type {Farm} from './pasture'

export type Effect={kind:'water'|'goods'|'coins',x:number,y:number,icon:number}
export function activity(s:Farm,b:Site){
 if(b==='cart')return s.trip/90
 if(b==='well')return s.refill/40
 const job=s.jobs[b]
 return job?job.ticks/job.duration:0
}
export function project(event:FarmEvent):Effect{
 if(event.kind==='sale')return {kind:'coins',icon:14,x:84,y:15}
 const icon=products[event.item][2]
 if(event.kind==='pickup')return {kind:'goods',icon,x:event.x,y:event.y}
 const building=buildings[event.site]
 return {kind:'goods',icon,x:building[2],y:building[3]}
}
