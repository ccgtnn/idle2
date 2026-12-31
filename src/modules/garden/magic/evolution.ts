import {secret,eye} from './secrets'
import {bank,title} from './catalog'
import {oldest} from './lab'
import type {Grove,Plant} from './model'
import {element} from './traits'

// Stable IDs also identify the brew and the extra visitor. Any listed element qualifies alone.
export const evolution=[
 {id:6,name:'Жаролёдный лотос',elements:[1,7,4],cost:[0,4]},
 {id:5,name:'Орхидея затмения',elements:[2,10,8],cost:[1,5]},
 {id:3,name:'Жемчужная колыбель',elements:[9,6,5],cost:[2,3]},
 {id:7,name:'Грозовой бонсай',elements:[4,9,2],cost:[4,3]},
 {id:10,name:'Звёздная пасть',elements:[8,5,3,7],cost:[5,1]},
 {id:9,name:'Хрустальный перезвон',elements:[3,1,6,10],cost:[0,2]}
]
export const bloom=(id:number)=>evolution.find(x=>x.id===id)
export const plantName=(p:Plant)=>secret(p.mutation)?.name??bloom(p.bloom)?.name??title(p.id)
export const options=(p:Plant)=>evolution.filter(x=>x.elements.includes(element(p)))
export function price(s:Grove,id:number){
 const form=bloom(id)
 const slot=oldest(s,id)
 const items=form?.cost.map((k,j)=>({k,amount:3-j,have:s.materials[k]}))??[]
 return {slot,items,ready:!!form&&slot>=0&&items.every(x=>x.have>=x.amount)}
}
export function develop(s:Grove,i:number,id:number){
 const p=s.beds[i]
 if(!p?.path||p.bloom||!options(p).some(x=>x.id===id))return false
 const {slot,items,ready}=price(s,id)
 if(!ready)return false
 s.bottles[slot]--
 for(const {k,amount} of items)s.materials[k]-=amount
 p.bloom=id
 return true
}
export function extraCatch(s:Grove,side:number,id:number){
 return id>0&&s.beds.some((p,i)=>p?.bloom===id&&bank(i)===side)
}
export function waterBonus(p:Plant,tonic:number){
 if(tonic<0)return 0
 if(p.mutation===eye)return 10
 if(tonic&&tonic===p.bloom)return 6
 return tonic&&tonic===element(p)?4:2
}
