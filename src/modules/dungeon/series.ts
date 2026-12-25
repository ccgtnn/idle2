import {stat,type Build} from './tree'
import {value,type Ranks} from './perks'

// streak counts successful swaps for rhythm. The visible level can decay independently.
export type Series={build?:Build,fast?:boolean,rank?:number,streak:number,streakMs:number,level?:number,fading?:boolean,perks:Ranks}
const factors=[1,1,1.2,1.4,1.6,1.8,2,2.25,2.5,2.75,3]
const cap=factors.length-1
export const decayMs=1500
export const seriesTime=(s:Series)=>3000+stat(s.build,'time')+5*(s.rank??0)+value(s.perks,'tempo')
export const decay=(s:Series)=>decayMs+stat(s.build,'decay')
export const interval=(s:Series)=>s.fading?decay(s):seriesTime(s)
export const level=(s:Series)=>s.level??Math.min(cap,s.streak)
export const factor=(n:number)=>factors[Math.min(n,cap)]
export const multiplier=(s:Series)=>factor(level(s))+(level(s)>=cap?stat(s.build,'cap'):0)

export function startMove<T extends Series>(s:T):T{
 return {...s,fast:!!s.streak&&!s.fading&&seriesTime(s)-s.streakMs<=2000,streak:s.streak+1,level:Math.min(cap,level(s)+1),fading:false,streakMs:seriesTime(s)}
}
export function ageSeries(s:Series,ms:number){
 if(!s.streak)return
 if(ms<s.streakMs){s.streakMs-=ms;return}
 const over=ms-s.streakMs
 s.level=Math.max(0,level(s)-1-Math.floor(over/decay(s)))
 s.fading=s.level>0
 s.streakMs=s.fading?decay(s)-over%decay(s):0
 if(!s.level)s.streak=0
}
export function validSeries(s:Series){
 return (s.fading===undefined||typeof s.fading==='boolean')&&
  (s.level===undefined?!s.fading:Number.isInteger(s.level)&&s.level<=Math.min(s.streak,cap)&&
   (s.streak>0?s.level>0:s.level===0&&!s.fading))&&s.streakMs<=interval(s)
}

export const atPeak=(s:Series)=>level(s)>=cap
