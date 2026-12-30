import type {historyByDay} from './index'

type Days=ReturnType<typeof historyByDay>
const size=30

export function historyPage(days:Days,requested:number){
 const count=days.reduce((n,day)=>n+day.entries.length,0)
 const pages=Math.max(1,Math.ceil(count/size))
 const page=Math.max(1,Math.min(pages,requested))
 const visible:Days=[]
 let skip=(page-1)*size,left=size
 for(const day of days){
  if(skip>=day.entries.length){
   skip-=day.entries.length
   continue
  }
  const entries=day.entries.slice(skip,skip+left)
  visible.push({...day,entries})
  left-=entries.length
  if(!left)break
  skip=0
 }
 return {visible,page,pages}
}
