import {skies,skyWing} from './sky/catalog'
import {legends,legend} from './legends'
import {wings} from './catalog'
import type {Grove,Plant} from './model'

// Append only. The position after the eleven common species is the saved visitor ID.
export const rare=[
 {name:'Полярная заря',flower:6,second:7,color:'#95e8ff'},
 {name:'Лунная княгиня',flower:5,second:2,color:'#ffca78'},
 {name:'Белый опал',flower:3,second:6,color:'#9df1c0'},
 {name:'Искра грозы',flower:7,second:4,color:'#e0b6ff'},
 {name:'Звёздная тень',flower:10,second:8,color:'#ff9bd7'},
 {name:'Золотой звон',flower:9,second:1,color:'#ffe397'}
]
export const wingNames=[...wings,...rare.map(x=>x.name),...legends.map(x=>x.name),...skies.map(x=>x.name)]
export const species=(id:number)=>rare[id-wings.length] as typeof rare[number]|undefined
export function rareId(bloom:number){
 const n=rare.findIndex(x=>x.flower===bloom)
 return n<0?-1:wings.length+n
}
export const attracts=(p:Plant)=>p.gift===1?rareId(p.bloom):-1
export function compatible(wing:number,id:number){
 const r=species(wing)
 return (legend(wing)??skyWing(wing))?.recipes.includes(id)??(!!r&&(r.flower===id||r.second===id))
}
export function substitutes(s:Grove,id:number){
 return s.wings.flatMap((n,k)=>n>0&&compatible(k,id)?[k]:[])
}
export const firstRecipe=(wing:number)=>species(wing)?.flower??skyWing(wing)?.recipes[0]??wing
