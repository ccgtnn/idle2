import {plant,plotCount,plotLimit} from './field-crops'
import type {Farm} from './farm-state'
import {keepOnPath} from './paths'
import {waterCost} from './water'
import type {Point} from './forage'

const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.8)
const spacing=6
const maxSnap=18
// Human taps may land slightly outside the herd path; auto-planting keeps the strict rules.
export function plantAtTap(s:Farm,x:number,y:number,wheat:boolean){
 if(s.water<waterCost(s))return {ok:false as const,error:'Набери воду в колодце'}
 if(plotCount(s)>=plotLimit)return {ok:false as const,error:'Полянка заполнена'}
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<4||x>96||y<22||y>86)return {ok:false as const,error:'Выбери место на поляне'}
 const tapped={x,y},base={...tapped};keepOnPath(base)
 if(distance(tapped,base)>maxSnap)return {ok:false as const,error:'Выбери траву ближе к центру поляны'}
 const spot=freePatch(base,[...s.grass,...s.wheat])
 if(!spot)return {ok:false as const,error:'Рядом уже растут посевы · выбери другое место'}
 const error=plant(s,spot.x,spot.y,wheat)
 return error?{ok:false as const,error}:{ok:true as const,spot,relocated:distance(tapped,spot)>3}
}

export function freePatch(base:Point,existing:readonly Point[]){
 let spot=base
 // A second tap on a patch plants beside it, rather than consuming water on an invisible stack.
 if(!patchFits(spot,existing)){
  let found:Point|undefined
  for(const radius of [7,12]){
   for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,p={x:base.x+Math.cos(angle)*radius,y:base.y+Math.sin(angle)*radius/1.8}
    keepOnPath(p)
    if(distance(base,p)<=radius+.001&&patchFits(p,existing)){found=p;break}
   }
   if(found)break
  }
  if(!found)return undefined
  spot=found
 }
 return spot
}
export const patchFits=(p:Point,existing:readonly Point[])=>existing.every(q=>distance(p,q)>=spacing)
