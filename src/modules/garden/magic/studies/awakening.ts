import {bank,family,form,limit} from '../catalog'
import type {Grove} from '../model'
import {schedule} from '../traps'
import {studies} from './catalog'

export function infusion(s:Grove,k:number,i:number,id:number,path:number){
 const task=studies[k],p=s.beds[i],f=form(id)
 if(![k,i,id].every(Number.isInteger)||!task||!s.experiments.reports[k]||!p||!f||
  family(p.id)!==task.item||family(id)!==task.item||form(p.id)&&p.id!==id||
  (path!==1&&path!==2)||p.path===path&&p.id===id)return null
 const ready=s.wings[task.wing]>0&&s.materials[task.item]>=2&&s.materials[f.cost]>=1
 return {ready,wing:task.wing,item:task.item,cost:f.cost}
}
export function awaken(s:Grove,k:number,i:number,id:number,path:number){
 const mix=infusion(s,k,i,id,path)
 if(!mix?.ready||(path!==1&&path!==2))return false
 const p=s.beds[i]!
 s.materials[mix.item]-=2
 s.materials[mix.cost]--
 s.wings[mix.wing]--
 p.id=id
 p.path=path
 s.known[id]=true
 s.watered=Math.min(limit,s.watered+1)
 schedule(s,bank(i))
 return true
}
