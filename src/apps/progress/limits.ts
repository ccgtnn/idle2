import {facts,identify,identities,type Identities,type Diary,type Fact} from '../../modules/special'
export type Limits={ids?:Identities,baseline:Record<string,number>,paid:Record<string,number>,lastId:number}
export const emptyLimits=():Limits=>({baseline:{},paid:{},lastId:0})
// Never erase a limit on undo, deletion or v1 restore.
export function advance(limits:Limits,rows:Diary,excellent:number,importing:boolean){
 const ids=limits.ids??=identities()
 identify(ids,rows)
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
