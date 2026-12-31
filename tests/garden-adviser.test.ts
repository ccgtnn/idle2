import {it,expect} from 'vitest'
import {profile} from '../src/modules/garden/magic/trial/squad'
import {seedling} from '../src/modules/garden/magic/state'
import {advise} from '../src/modules/garden/magic/trial/advice'
import {stats,initial,thorn,advance,type Battle} from '../src/modules/garden/magic/trial/battle'
function exhaustive(foe:number,s:ReturnType<typeof stats>,b:Battle){
 let best:{turn:number,hp:number,first:number}|undefined
 function visit(b:Battle,first?:number){
  if(first!==undefined&&b.result==='won'&&(!best||best.turn>b.turn||best.turn===b.turn&&b.hp>best.hp)) best={turn:b.turn,hp:b.hp,first}
  if(b.result!=='fight')return
  for(let i=0;i<(b.used?3:6);i++)visit(advance(foe,s,b,i).next,first??i)
 }
 visit(b)
 return best??undefined
}
let cases=0,enhanced=0
// All six skills rotate through each role. Compare the cached search with a full enumeration.
for(let k=0;k<6;k++)it('matches exhaustive advice for wing rotation '+k,()=>{
 const team=[1,7,9].map((id,i)=>profile({...seedling(id,0),skill:(k+i)%6+1}))
 for(let f=0;f<=thorn;f++){
  for(let j=0;j<3;j++){
   const sample={id:(k+f*2+j)%11,grade:(k+2*j)%5}
   const s=stats(sample,team)
   const b=initial(f,s)
   if(j===1)Object.assign(b,{turn:3,energy:37,hp:61,enemy:123})
   if(j===2)Object.assign(b,{turn:5,energy:56,hp:94,enemy:139,...(f===thorn?{rage:4}:{})})
   const a=advise(f,sample,b,team)
   expect(a).toEqual(exhaustive(f,s,b))
  }
 }
},15000)
