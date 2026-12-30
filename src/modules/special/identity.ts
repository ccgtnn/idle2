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
type Task=Identities['tasks'][number]
const taskKey=(t:Task)=>t.date+'/'+t.title

// Only absent tasks can be matched again. Live keys stay reserved for the whole pass.
function absentTasks(tasks:Identities['tasks'],occupied:Set<number>){
 const index=new Map<string,number[]>()
 for(const id of Object.keys(tasks).map(Number)){
  if(occupied.has(id))continue
  const key=taskKey(tasks[id])
  const group=index.get(key)
  if(group)group.push(id)
  else index.set(key,[id])
 }
 return index
}

export function identify(ids:Identities,rows:Diary,importing=false,match?:Match){
 const occupied=new Set(rows.filter(r=>r.kind==='task').map(r=>ids.aliases[r.id]).filter(Boolean))
 const used=new Set<number>()
 let absent:Map<string,number[]>|undefined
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
    absent??=absentTasks(ids.tasks,occupied)
    const candidates=absent.get(taskKey(row))?.filter(n=>!occupied.has(n))??[]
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
