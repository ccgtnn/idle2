import type {FarmEvent} from './events'
import {buildings,products,type Site} from './catalog'
import type {Farm} from './farm-state'
import {nextJob} from './production'

export type Effect={kind:'water'|'goods'|'coins'|'escape',loot?:number,qty?:number,x:number,y:number,icon:number}
export function activity(s:Farm,b:Site){
 if(b==='cart')return s.trip/s.tripTotal
 if(b==='well')return s.refill/s.refillTotal
 const job=nextJob(s,b)
 return job?job.ticks/job.duration:0
}
// The first and last 1.1 seconds are visible on the field. Between them the cart is offstage.
export function cartPosition(remaining:number,total=90){
 return Math.max(0,Math.min(1,(total-remaining)/11,remaining/11))*132
}
export function project(event:FarmEvent):Effect{
 if(event.kind==='escape')return {...event,loot:event.loot?products[event.loot][2]:undefined}
 if(event.kind==='sale')return {kind:'coins',icon:14,x:84,y:15}
 const icon=products[event.item][2]
 if(event.kind==='pickup')return {kind:'goods',icon,x:event.x,y:event.y}
 const building=buildings[event.site]
 return {kind:'goods',icon,x:building[2]+([0,-5,5][event.lane??0]??0),y:building[3]-(event.lane??0)*2,qty:event.qty}
}
