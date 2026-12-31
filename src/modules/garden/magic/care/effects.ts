import type {Care} from '../model'
export type {Care} from '../model'
import type {Plant} from '../model'

export const paths=['','Урожай','Приманка','Импульс']
export const goals=[3,12,30]
export const maxXP=goals[goals.length-1]
export const pathOf=(recipe:number)=>[1,2,1,1,3,3,2,3,3,1,2][recipe]
export const points=(p:Plant,id:number)=>p.care?.xp[id-1]??0
export function tier(xp:number){
 return xp>=goals[2]?3:xp>=goals[1]?2:xp>=goals[0]?1:0
}
export const rank=(p:Plant,id:number)=>p.care?.active===id?tier(points(p,id)):0
export function activate(p:Plant,id:number){
 if(!p.care||!Number.isInteger(id)||id<1||id>3||!tier(points(p,id))||p.care.active===id)return false
 p.care.active=id
 return true
}
// Award only after the harvest fits in storage, before consuming the tonic.
export function nurture(p:Plant,portions=p.stored){
 const c=p.care
 if(!c?.rate)return
 const id=pathOf(p.tonic)
 c.xp[id-1]=Math.min(maxXP,points(p,id)+c.rate*Math.min(p.charges,portions))
 if(!c.active&&tier(points(p,id)))c.active=id
 if(portions>=p.charges){c.wing=-1;c.rate=0}
}
