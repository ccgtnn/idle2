import type {Breed} from './breed-catalog'
import type {Animal,AnimalTrait,Lineage} from './forage'

export const breedingOrders={
 fastHen:{name:'Курятник старосты',cow:false,trait:'fast',breed:null,fee:60,reward:120,duration:240,icon:4},
 efficientCow:{name:'Молочное хозяйство',cow:true,trait:'efficient',breed:null,fee:90,reward:180,duration:360,icon:16},
 sapphireLine:{name:'Сапфировая линия',cow:false,trait:null,breed:'sapphire',fee:100,reward:220,duration:300,icon:4},
 lunarLine:{name:'Лунная линия',cow:true,trait:null,breed:'lunar',fee:150,reward:320,duration:420,icon:16}
} as const satisfies Record<string,{name:string,cow:boolean,trait:AnimalTrait|null,breed:Breed|null,fee:number,reward:number,duration:number,icon:number}>
export type BreedingOrder=keyof typeof breedingOrders
export const breedingOrderIds=Object.keys(breedingOrders) as BreedingOrder[]
export type BreedingJob=Lineage&{
 id:number,cow:boolean,breed:Breed|null,order:BreedingOrder|null,fee:number,started:number,readyAt:number
}
export type BreedingState={serial:number,job:BreedingJob|null,receipts:{id:number,order:BreedingOrder,tick:number,coins:number}[]}
export type BreedingOwner={breeding?:BreedingState}
export const breedingState=():BreedingState=>({serial:0,job:null,receipts:[]})
export const reservedHerdSlots=(s:BreedingOwner)=>s.breeding?.job?.order===null?1:0
export const herdLimit=7
export const occupiedHerdSlots=(s:BreedingOwner&{animals:Animal[]})=>s.animals.length+reservedHerdSlots(s)
export const breedingParent=(s:BreedingOwner,id:number)=>s.breeding?.job?.parents.includes(id)??false
export const orderDone=(s:BreedingOwner,order:BreedingOrder)=>s.breeding?.receipts.some(r=>r.order===order)??false
export const generationOf=(a:Animal)=>a.lineage?.generation??0
export const breedingTerms=(primary:Animal,order:BreedingOrder|null)=>order!==null?{fee:breedingOrders[order].fee,duration:breedingOrders[order].duration}:
 {fee:(primary.cow?45:30)+(primary.trait?(primary.cow?36:24):0),duration:primary.cow?320:200}
export function matchesOrder(a:Animal,order:BreedingOrder){
 const def=breedingOrders[order]
 return a.cow===def.cow&&(!def.trait||a.trait===def.trait)&&(def.breed?a.breed===def.breed:!a.breed)
}
