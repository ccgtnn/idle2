import type {Grove} from './model'
import {bank,elements} from './catalog'
import {element} from './traits'
// Index = visitor unlocked when its two host elements touch on one lawn.
export const pair:number[][]=[[],[6,10],[7,5],[9,6],[1,2],[2,10],[1,7],[4,9],[3,10],[3,1],[8,5]]
export const pairText=(e:number)=>pair[e].map(id=>elements[id]).join(' + ')
export function paired(s:Grove,side:number){
 const found=new Set<number>()
 for(let i=0;i<16;i++){
  const a=s.beds[i]
  if(!a||bank(i)!==side)continue
  for(const j of [i+1,i+4]){
   const b=s.beds[j]
   if(!b||bank(j)!==side)continue
   const x=element(a),y=element(b)
   if(x===y||!x||!y)continue
   const e=pair.findIndex(p=>p.includes(x)&&p.includes(y))
   if(e>0)found.add(e)
  }
 }
 return [...found]
}
