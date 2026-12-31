import {freshReports} from '../studies/catalog'
import {grades,recipes} from '../formula'
import type {Grove} from '../model'

// Stable pair order. Each resource has a characteristic effect in both roles.
export const traits=[8,5,3,9,7,10]
export const qualities=['Нестабильная','Смягчённая','Устойчивая']
const pair=(a:number,b:number,wing:number,name:string)=>({a,b,wing,name})
export const pairs=[
 pair(0,1,5,'Звёздное стекло'),pair(2,0,3,'Хрустальная кровь'),pair(0,3,9,'Солнечный панцирь'),
 pair(4,0,7,'Огненная грань'),pair(5,0,1,'Морозная дымка'),pair(1,2,6,'Бегущий родник'),
 pair(3,1,0,'Медовая орбита'),pair(1,4,4,'Шаровая молния'),pair(5,1,10,'Сон кометы'),
 pair(2,3,2,'Роса рассвета'),pair(4,2,8,'Терновый жар'),pair(2,5,3,'Лунный пульс'),
 pair(3,4,7,'Пылающая смола'),pair(5,3,0,'Сумеречный мёд'),pair(4,5,4,'Грозовая пыльца')
]
// Amber protects, crystal sharpens aim. Each pair affects two distinct stats.
export const offset=55
export const size=pairs.length*qualities.length*grades.length
export const freshExperiments=()=>({reports:freshReports(),made:Array<number>(size).fill(0),stock:Array<number>(size).fill(0)})
export type Sample={id:number,grade:number,mix?:number}
export const slotOf=(pair:number,quality:number,grade:number)=>offset+(pair*3+quality)*5+grade
export function dose(slot:number):Sample|null{
 if(!Number.isInteger(slot)||slot<0||slot>=offset+size)return null
 if(slot<offset)return {id:Math.floor(slot/5),grade:slot%5}
 const mix=Math.floor((slot-offset)/5)
 return {id:traits[pairs[Math.floor(mix/3)].a],grade:slot%5,mix}
}
export const blendName=(s:Sample)=>s.mix===undefined?recipes[s.id].name:pairs[Math.floor(s.mix/3)].name
export const label=(s:Sample)=>blendName(s)+' · '+(s.mix===undefined?'':qualities[s.mix%3]+' · ')+grades[s.grade].name
export function sideEffect(s:Sample){
 if(s.mix===undefined)return null
 const q=s.mix%3,stat=recipes[traits[pairs[Math.floor(s.mix/3)].b]].stat
 const power=q===0?-18:q===1?-8:s.grade<3?-3:s.grade===3?4:9
 return {stat,power}
}
export const quantity=(s:Grove,slot:number)=>slot<offset?s.bottles[slot]:s.experiments.stock[slot-offset]
export function useDose(s:Grove,slot:number){
 if(!dose(slot)||!quantity(s,slot))return false
 if(slot<offset)s.bottles[slot]--
 else s.experiments.stock[slot-offset]--
 return true
}
export function inventory(s:Grove){
 return [...s.bottles,...s.experiments.stock].flatMap((n,k)=>n?[{n,k,label:label(dose(k)!)}]:[])
}
