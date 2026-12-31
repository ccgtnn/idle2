import type {Plant,Grove} from './model'
import {bank,form,type Effect} from './catalog'
export function has(p:Plant|null,e:Effect){
 if(!p)return false
 const f=form(p.id)
 return !!f&&(f.passive===e||p.path>0&&f.paths[p.path-1]===e)
}
export const element=(p:Plant)=>form(p.id)?.element??0
export const sameSide=(s:Grove,side:number)=>s.beds.filter((p,i):p is Plant=>!!p&&bank(i)===side)
export function rooted(s:Grove,i:number){
 return s.beds.filter((p,j)=>bank(i)===bank(j)&&(Math.abs(i-j)===4||Math.floor(i/4)===Math.floor(j/4)&&i!==j)&&has(p,'root')).length
}
export const cap=(s:Grove,side:number)=>4+(s.journal.active===2?3:0)+2*sameSide(s,side).filter(p=>has(p,'dew')).length
export const labBoost=(s:Grove)=>Math.min(3,s.beds.filter(p=>has(p,'lab')).length)*20
