import type {Farm} from './farm-state'
import {hasMastery} from './mastery'
import {keepOnPath,reachable} from './paths'
import {waterCost,spendWater,irrigationUnlocked} from './water'
import type {Point} from './forage'

export const plotLimit=24
export const plotCount=(s:Farm)=>s.grass.length+s.wheat.length
export const sowSpots:readonly Point[]=[{x:44,y:43},{x:53,y:43},{x:62,y:43},{x:44,y:53},{x:53,y:53},{x:62,y:53}]
export function plant(s:Farm,x:number,y:number,wheat:boolean){
 if(s.water<waterCost(s))return 'Набери воду в колодце'
 if(x<5||x>95||y<26||y>79)return 'Выбери место на поляне'
 if(!reachable(x,y))return 'Выбери свободное место ближе к центру поляны'
 // Keep the actual patch on playable grass even when a touch lands near its edge.
 const spot={x,y};keepOnPath(spot)
 if(plotCount(s)>=plotLimit)return 'Полянка заполнена'
 spendWater(s)
 const grow=s.season.active==='sun'?40:80
 if(wheat)s.wheat.push({id:++s.id,...spot,ready:s.tick+grow,grow})
 else s.grass.push({id:++s.id,...spot})
 return ''
}

export function wheatInProgress(s:Farm){
 let count=s.stock.wheat??0
 for(const item of s.drops)if(item.item==='wheat')count++
 return count+s.wheat.length
}
function autoSpot(s:Farm){
 for(const p of sowSpots){
  const near=(q:Point)=>Math.hypot(p.x-q.x,p.y-q.y)<4
  if(!s.wheat.some(near)&&!s.grass.some(near))return p
 }
}
// Once a second, use available water for the herd first. Never bypass plant().
export function tendField(s:Farm){
 if(s.tick%10||plotCount(s)>=plotLimit)return
 if(s.irrigation&&irrigationUnlocked(s)&&!s.grass.length){
  const hungry=s.animals.find(a=>!a.satiety&&!a.food)
  if(hungry){
   const patch={x:hungry.x,y:hungry.y}
   keepOnPath(patch)
   plant(s,patch.x,patch.y,false)
  }
 }
 if(!s.autoSow||!hasMastery(s,'well','b')||s.wheat.length>=6)return
 if(s.water<2&&waterCost(s)!==0||wheatInProgress(s)>=10)return
 const spot=autoSpot(s)
 if(spot)plant(s,spot.x,spot.y,true)
}
