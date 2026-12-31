import {family,form,limit} from '../catalog'
import type {Grove} from '../model'
import {rank} from '../care/effects'
import {bottle} from '../queue'
import {forecastSky,skies,period} from './catalog'

export function reward(s:Grove,i:number){
 const p=s.beds[i]
 if(!p||!form(p.id))return null
 const event=forecastSky(s.clock,s.sky.last)
 const {id,path}=event.sky
 const level=rank(p,path),item=family(p.id)
 const wings=1+(path===2?level:0)
 const materials=path===1?3*level:0
 const time=path===3&&s.job?Math.min(6000*level,Math.max(0,s.job.ready-s.clock)):0
 const fits=s.materials[item]+materials<=limit&&s.wings[id]+wings<=limit&&s.sky.haul[path-1]+wings<=limit
 return {event,id,level,item,wings,materials,time,fits}
}
// One shared catch for both traps. A delayed click must not claim a later flight.
export function catchSky(s:Grove,i:number,turn:number){
 const r=reward(s,i)
 if(!r?.fits||!r.event.available||turn!==r.event.turn)return false
 s.sky.last=turn
 s.sky.haul[r.event.sky.path-1]+=r.wings
 s.wings[r.id]+=r.wings
 s.caught[r.id]=true
 s.materials[r.item]+=r.materials
 if(r.time&&s.job){s.job.ready-=r.time;bottle(s)}
 return true
}
export function validSky(s:Grove){
 const x=s.sky
 if(!x||Object.keys(x).sort().join(' ')!=='haul last'||!Number.isSafeInteger(x.last)||
  x.last< -1||x.last>Math.floor(s.clock/period)||!Array.isArray(x.haul)||x.haul.length!==skies.length)return false
 if(x.last>=0&&(!x.haul[x.last%skies.length]||!s.known.some((v,id)=>v&&form(id))))return false
 return skies.every(({id,path},k)=>{
  const n=x.haul[k],windows=Math.floor((x.last-k)/skies.length)+1
  return Number.isSafeInteger(n)&&n>=0&&n<=limit&&n<=windows*(path===2?4:1)&&
   s.caught[id]===!!n&&s.wings[id]+s.queue.filter(o=>o.wing===id).length<=n
 })
}
