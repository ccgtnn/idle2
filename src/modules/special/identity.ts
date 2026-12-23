import type {Diary} from './types'

// v1 row numbers are local to a particular export. Retain the original reward
// keys separately when a restore removes a row or changes its number.
export type Identities={
 nights:Record<string,number>
 aliases:Record<number,number>
 tasks:Record<number,{date:string,title:string}>
}
export const identities=():Identities=>({nights:{},aliases:{},tasks:{}})
type Match=(keys:number[],importance:number)=>number[]
export function identify(ids:Identities,rows:Diary,importing=false,match?:Match){
 const occupied=new Set(rows.filter(r=>r.kind==='task').map(r=>ids.aliases[r.id]).filter(Boolean))
 const used=new Set<number>()
 for(const row of rows){
  const known=ids.aliases[row.id]
  if(importing&&known&&ids.tasks[known]){
   const task=ids.tasks[known]
   if(row.kind!=='task'||task.date!==row.date||task.title!==row.title)
    throw Error('Номер принадлежит другому делу. Сверьте копии дневника.')
  }
  if(row.kind==='training')continue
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
    if(candidates.length===1)key=candidates[0]
    if(candidates.length>1){
     const matches=match?.(candidates,row.importance)??[]
     // Pair equivalent keys by rank only for a complete group of identical rows.
     const complete=matches.length>1&&rows.filter(r=>r.kind==='task'&&!ids.aliases[r.id]&&
      r.date===row.date&&r.title===row.title&&r.importance===row.importance&&r.done===row.done).length===matches.length
     if(matches.length!==1&&!complete)throw Error('Несколько одноимённых дел за день. Сверьте важность или восстановите копию с исходными номерами.')
     key=matches.reduce((a,b)=>Math.min(a,b))
    }
   }else if(!ids.tasks[known])throw Error('Номер уже занят записью сна')
   ids.tasks[key]={date:row.date,title:row.title}
   occupied.add(key)
  }
  if(used.has(key))throw Error('Неоднозначные номера записей. Сверьте дневник.')
  used.add(key)
  ids.aliases[row.id]=key
 }
}
