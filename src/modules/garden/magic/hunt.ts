import type {Grove} from './model'
import {legends} from './legends'
import {legal,nextSteps,trail} from './trails'
import {oldest} from './lab'
import {limit} from './catalog'

export function step(s:Grove,k:number,j:number){
 const h=s.hunts[k]
 if(!h||!Number.isInteger(k))return false
 const t=trail(k,h.wins)
 const back=j===t.start?0:h.path.indexOf(j)+1
 if(j===t.start||back){
  if(back===h.path.length)return false
  h.path.length=back
 }else{
  if(!nextSteps(t,h.path).includes(j))return false
  h.path.push(j)
 }
 return true
}
export function conditions(s:Grove,k:number){
 const x=legends[k],h=s.hunts[k]
 const host=s.beds.findIndex(p=>p?.mutation===x.host)
 const slot=oldest(s,x.bait)
 const solved=h.path.at(-1)===trail(k,h.wins).end
 const full=h.wins>=limit||s.wings[x.id]>=limit
 return {host,slot,solved,full,ready:solved&&!full&&host>=0&&slot>=0}
}
export function claimWing(s:Grove,k:number){
 const h=s.hunts[k],x=legends[k]
 if(!Number.isInteger(k)||!h||!x)return false
 const price=conditions(s,k)
 if(!price.ready||!legal(trail(k,h.wins),h.path))return false
 s.bottles[price.slot]--
 s.wings[x.id]++
 s.caught[x.id]=true
 h.wins++
 h.path=[]
 return true
}
