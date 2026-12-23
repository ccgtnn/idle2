import {facts,identify,identities,type Identities,type Diary,type Fact} from '../../modules/special'
export type Limits={ids?:Identities,baseline:Record<string,number>,paid:Record<string,number>,lastId:number}
export const emptyLimits=():Limits=>({baseline:{},paid:{},lastId:0})
// v1 lacks stable IDs. Only interchangeable histories can share a tie-break.
function matchTask(limits:Limits,keys:number[],importance:number){
 const paid=(id:number)=>limits.paid['task/'+id]??0
 const baseline=(id:number)=>limits.baseline['task/'+id]??0
 const exact=keys.filter(id=>Math.max(paid(id),baseline(id))===importance)
 if(!exact.length)return []
 const [sample]=exact
 return exact.every(id=>paid(id)===paid(sample)&&baseline(id)===baseline(sample))?exact:[]
}
// Never erase a limit on undo, deletion or v1 restore.
export function advance(limits:Limits,rows:Diary,excellent:number,importing:boolean){
 const ids=limits.ids??=identities()
 identify(ids,rows,importing,(keys,importance)=>matchTask(limits,keys,importance))
 const due:(Fact&{from:number})[]=[]
 limits.lastId=Math.max(limits.lastId,rows.at(-1)?.id??0)
 for(const fact of facts(rows,excellent,ids.aliases)){
  const {key,units}=fact
  const from=Math.max(limits.baseline[key]??0,limits.paid[key]??0)
  if(importing)limits.baseline[key]=Math.max(limits.baseline[key]??0,units)
  else if(units>from){
   due.push({...fact,from})
   limits.paid[key]=units
  }
 }
 return due
}
