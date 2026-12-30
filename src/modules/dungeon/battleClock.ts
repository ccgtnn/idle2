import {tick,type Battle} from './battle'
export function battleClock(){
 let previous=0
 function advance(t:number,state:Battle,running:boolean,busy:boolean){
  const delta=previous?t-previous:0
  previous=t
  if(!running)return
  if(delta>1500)return 'pause'
  const next=tick(state,delta,busy)
  const struck=next.strikes+next.addStrikes!==state.strikes+state.addStrikes
  return {next,struck}
 }
 return {advance,reset(){previous=0}}
}
