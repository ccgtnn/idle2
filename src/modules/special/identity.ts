import type {Diary} from './types'

// v1 row numbers are local to a particular export. Retain the original reward
// keys separately when a restore removes a row or changes its number.
export type Identities={
 nights:Record<string,number>
 aliases:Record<number,number>
 tasks:Record<number,{date:string,title:string}>
}
export const identities=():Identities=>({nights:{},aliases:{},tasks:{}})
export function identify(ids:Identities,rows:Diary){
 const occupied=new Set(rows.filter(r=>r.kind==='task').map(r=>ids.aliases[r.id]).filter(Boolean))
 const used=new Set<number>()
 for(const row of rows){
  if(row.kind==='training')continue
  const known=ids.aliases[row.id]
  let key=known??row.id
  if(row.kind==='sleep'){
   const night=ids.nights[row.date]
   if((known&&night&&known!==night)||ids.tasks[key])throw Error('Неоднозначная дата сна. Сверьте дневник.')
   key=night??key
   ids.nights[row.date]=key
  }else{
   if(!known){
    // Match removed tasks one-to-one. Never collapse two equal live tasks.
    const candidates=Object.keys(ids.tasks).map(Number).filter(n=>!occupied.has(n)&&
     ids.tasks[n].date===row.date&&ids.tasks[n].title===row.title)
    key=candidates[0]??key
   }else if(!ids.tasks[known])throw Error('Номер уже занят записью сна')
   ids.tasks[key]={date:row.date,title:row.title}
   occupied.add(key)
  }
  if(used.has(key))throw Error('Неоднозначные номера записей. Сверьте дневник.')
  used.add(key)
  ids.aliases[row.id]=key
 }
}
