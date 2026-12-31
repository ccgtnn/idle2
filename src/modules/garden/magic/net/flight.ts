import type {Session} from '../model'
export type {Session} from '../model'
import {wings} from '../catalog'
import {rare,species,firstRecipe} from '../rare'
import {recipes} from '../formula'

export const rounds=3
export const count=wings.length+rare.length
export const newNet=()=>({best:Array<number>(count).fill(0),run:null as Session|null})
export const mastered=(best:number[],wing:number)=>best[wing]===rounds
export const hits=(r:Session)=>r.marks.filter(Boolean).length
export function price(wing:number,bait:number){
 const r=recipes[firstRecipe(wing)]
 return {item:bait?r.b:r.a,amount:bait?2:1}
}
export function pattern(wing:number,bait:number,attempt:number){
 const key=wing*7+attempt*5
 const rare=!!species(wing)
 const duration=(bait?2050:2850)-(rare?240:0)-attempt*140
 const radius=(bait?38:47)-(rare?3:0)
 return {
  duration,radius,inner:18,reverse:!!(key%2),
  target:[.5,.35,.62,.43,.68,.39,.56][(wing+attempt*5)%7],
  bend:[39,55,33,50][key%4],phase:(key%6)*Math.PI/3
 }
}
export type Pattern=ReturnType<typeof pattern>
// Game logic and SVG use the same 400 × 224 coordinate system.
export function point(f:Pattern,t:number){
 return {x:40+320*t,y:112+f.bend*Math.sin(t*Math.PI*2+f.phase)}
}
export function location(f:Pattern,elapsed:number){
 const progress=elapsed/f.duration%2
 const t=progress<1?progress:2-progress
 return point(f,f.reverse?1-t:t)
}
export function grade(f:Pattern,elapsed:number){
 const center=point(f,f.target),b=location(f,elapsed)
 const distance=Math.hypot(b.x-center.x,b.y-center.y)
 return distance<=f.inner?2:distance<=f.radius?1:0
}
export const yieldOf=(bait:number,mark:number)=>mark===0?0:bait&&mark===2?2:1
export const total=(r:Session)=>r.marks.reduce((n,m)=>n+yieldOf(r.bait,m),0)
