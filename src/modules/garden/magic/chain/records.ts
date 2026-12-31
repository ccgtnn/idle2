import {browserSlot} from '../../../../core/browser-snapshot'
import {decode,encode} from './puzzles'
import {lessons} from './practice'
import type {Step} from './rules'

const prefix=import.meta.env.GARDEN_HOSTED?'idle2.game.practice.v1.':'idle2.fellaria.practice.v1.'
const slot=(k:number)=>browserSlot(prefix+lessons[k].key)
export const loadRecords=()=>lessons.map((_,k)=>decode(k,slot(k).read()))
export function storeRecord(k:number,steps:Step[]){
 const data=encode(steps)
 if(!decode(k,data))return false
 const target=slot(k)
 if(target.read()!==null&&!decode(k,target.read()))return false
 return target.write(data)==='saved'
}
