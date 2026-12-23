import {minute,clock} from '../../core/time'
import {save,type Diary} from './index'

// 23 December 2026, 08:42 in Yekaterinburg.
export const initial=1797997320000
export function instant(now:number,time:string,yesterday:boolean){
 const minutes=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3))
 return now+(minutes(time)-minutes(clock(now))-(yesterday?1440:0))*minute
}
export function sample(stage:number){
 let rows:Diary=[]
 if(stage>=1)rows=save(rows,initial,{kind:'sleep',start:initial-492*minute,end:initial})
 if(stage>=2)rows=save(rows,initial,{kind:'training',strength:true,pushups:20,squats:30,abs:15})
 if(stage>=3)rows=save(rows,initial,{kind:'task',title:'Прочитать главу',done:true,importance:2})
 return rows
}
