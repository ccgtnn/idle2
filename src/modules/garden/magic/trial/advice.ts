import type {Squad} from './squad'
import {advance,moves,stats,type Battle,type Sample} from './battle'

// At most one empowered move per path. At most 9 × 3^8 sequences. Evaluate only when explicitly requested.
export function advise(foe:number,sample:Sample|null,b:Battle,team?:Squad){
 const s=stats(sample,team)
 const enhanced=team?.flatMap((p,i)=>p.skill?[i+moves.length]:[])??[]
 const normal=moves.map((_,i)=>i)
 const available=normal.concat(enhanced)
 // Equivalent positions after different move orders have identical continuations.
 // Remaining wing availability matters, the name of a spent skill does not.
 const seen=new Set<number>()
 let best:{turn:number,hp:number,first:number}|undefined
 function visit(state:Battle,first:number){
  if(state.result==='won'){
   if(!best||state.turn<best.turn||state.turn===best.turn&&state.hp>best.hp)
    best={turn:state.turn,hp:state.hp,first}
   return
  }
  if(state.result!=='fight'||best&&state.turn>=best.turn)return
  if(enhanced.length){
   // Each of HP, enemy HP and energy is below 1000. Phase and turn are in 0..8.
   const phase=(state.turn*10+(state.rage??0))*2+Number(!!state.used)
   const key=((phase*1000+state.hp)*1000+state.enemy)*1000+state.energy
   if(seen.has(key))return
   seen.add(key)
  }
  for(const i of state.used?normal:available){
   const next=advance(foe,s,state,i)!.next
   visit(next,first<0?i:first)
  }
 }
 if(b.result==='fight')visit(b,-1)
 return best
}
