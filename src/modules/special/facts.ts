import type {Diary} from './types'

import {sleepScore} from './status'
export type Kind='task'|'sleep'|'excellent'|'strength'|'pushups'|'squats'|'abs'
export type Fact={key:string,kind:Kind,units:number}
export function facts(rows:Diary,excellent:number){
 const result:Fact[]=[]
 for(const r of rows){
  if(r.kind==='task'){
   if(r.done)result.push({key:'task/'+r.id,kind:'task',units:r.importance})
  }else if(r.kind==='sleep'){
   result.push({key:'sleep/'+r.id,kind:'sleep',units:1})
   if(sleepScore(r.start,r.end)>=excellent)result.push({key:'excellent/'+r.id,kind:'excellent',units:1})
  }else{
   for(const kind of ['strength','pushups','squats','abs'] as const){
    const units=Number(r[kind])
    if(units)result.push({key:kind+'/'+r.date,kind,units})
   }
  }
 }
 return result
}
