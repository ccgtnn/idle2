import {defenders,type Hero,type Recruit} from '../../../modules/defense'
import {album} from '../../progress/album'
const extra=import.meta.glob<string>('./portraits/*.webp',{eager:true,import:'default'})
// Pose families for the six existing sheets. All other posts draw the album portrait.
const poses:Record<string,number>={'Мира':0,'Кайя':1,'Эйра':2,'Райна':3,'Веста':4,'Селестия':5}
export function collection(owned:Hero[],preview=false):Recruit[]{
 return defenders.flatMap(d=>{
  const entry=album.find(h=>h.key.replace(':','-')===d.key.replace(/-0/,'-'))
  const member=owned.find(h=>entry?.id?h.id===entry.id:h.name===d.n)
  if(!preview&&!member)return []
  return [{i:d.i,id:member?.id??d.key,name:d.n,stars:member?.stars??1,copies:member?.copies??2,
    skill:poses[d.n]??-1,image:member?.image??entry?.src??extra['./portraits/'+d.key+'.webp']}]
 })
}
