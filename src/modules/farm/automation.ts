import {goods,workshops,type WorkshopSite,type Basket,type Item} from './catalog'
import {specialReserve,type SpecialOwner} from './special-orders'
import {obj,exact,basket,int} from './save-checks'

type Plan={order:WorkshopSite[],minimum:Basket}
export type AutomationOwner={automation?:Plan}
export const maxMinimum=99
export const priority=(s:AutomationOwner):readonly WorkshopSite[]=>s.automation?.order??workshops
export const minimum=(s:AutomationOwner,k:Item)=>s.automation?.minimum[k]??0
export const protectedStock=(s:AutomationOwner&SpecialOwner,k:Item)=>Math.max(minimum(s,k),specialReserve(s,k))
export function keepsMinimum(s:AutomationOwner&{stock:Basket},cost:Basket){
 if(!s.automation)return true
 for(const k of Object.keys(cost) as Item[]){
  if(cost[k]&&(s.stock[k]??0)-cost[k]!<minimum(s,k))return false
 }
 return true
}
function settings(s:AutomationOwner){
 return s.automation??={order:[...workshops],minimum:{}}
}
export function setMinimum(s:AutomationOwner,k:Item,n:number){
 if(!goods.includes(k)||!int(n,0,maxMinimum))return false
 if(n)settings(s).minimum[k]=n
 else if(s.automation)delete s.automation.minimum[k]
 return true
}
export function moveWorkshop(s:AutomationOwner,site:WorkshopSite,direction:-1|1){
 const i=priority(s).indexOf(site),j=i+direction
 if(i<0||![-1,1].includes(direction)||j<0||j>=workshops.length)return false
 const order=[...priority(s)]
 order[i]=order[j];order[j]=site
 settings(s).order=order
 return true
}
export function validAutomation(a:unknown){
 if(!obj(a)||!exact(a,['order','minimum'])||!basket(a.minimum))return false
 const order=a.order
 return Array.isArray(order)&&order.length===workshops.length&&workshops.every(k=>order.includes(k))&&
  Object.values(a.minimum).every(n=>int(n,1,maxMinimum))
}
