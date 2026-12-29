import {play,type Board} from './index'
import {startMove,resolveWave,type Battle} from './battle'

// Commit all cascades before animation. Invalid swaps consume neither marks nor powers.
export function turn(state:Board,a:number,b:number,fight?:Battle){
 const d=fight?.depths
 const result=play(state,a,b,{barrels:fight?.hero==='iskra'?d?.marks:undefined,primed:d?.primed,up:!!d?.reverse})
 const outcomes:Battle[]=[]
 if(!fight||!result)return {result,outcomes}
 const started=startMove(fight)
 let f=started
 if(d){
  const rim=d.rim===a?b:d.rim===b?a:d.rim
  f={...f,depths:{...d,rim,second:d.second===a?b:d.second===b?a:d.second,reverse:Math.max(0,d.reverse-1)}}
 }
 for(const wave of result.waves){
  f=resolveWave(f,wave,outcomes.length+1)
  outcomes.push(f)
 }
 return {result,outcomes,started}
}
