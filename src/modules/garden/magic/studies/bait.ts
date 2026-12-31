import {bank,family,form} from '../catalog'
import type {Grove} from '../model'
import {studies} from './catalog'

// Remember the source form, so moving a plant cannot change a paid flight.
export function lure(s:Grove,id:number){
 const branch=form(id),item=family(id),k=studies.findIndex(v=>v.item===item)
 if(!Number.isInteger(id)||!branch||!s.experiments.reports[k])return null
 return {id,item,wing:studies[k].wing,ingredient:branch.element}
}
export function lures(s:Grove,side:number){
 const ids=new Set(s.beds.flatMap((p,i)=>p&&bank(i)===side?[p.id]:[]))
 return [...ids].flatMap(id=>lure(s,id)??[])
}
export function validBait(s:Grove,side:number){
 const c=s.cages[side]
 if(c.bait===undefined)return true
 const recipe=lure(s,c.bait)
 return !!recipe&&s.known[c.bait]&&s.caught[recipe.ingredient]&&c.next>0&&c.catches.length<3*c.level
}
