import {fee,secret,unlocked} from "./secrets"
import {bank} from "./catalog"
import {schedule} from "./traps"
import type {Grove} from './model'
import {bloom} from './evolution'
import {oldest,pending,series,seriesCost} from './lab'
import {element} from './traits'

export const giftNames=['','Редкий зов','Живой источник']
export function requirements(s:Grove,i:number,gift:number){
 const p=s.beds[i],f=p&&bloom(p.bloom)
 if(!p||!p.path||p.gift||!f||(gift!==1&&gift!==2))return null
 const flasks=[element(p),p.bloom].map(id=>({id,slot:oldest(s,id)}))
 const items=f.cost.map((k,j)=>({k,amount:j===gift-1?6:3,have:s.materials[k]}))
 return {flasks,items,ready:flasks.every(x=>x.slot>=0)&&items.every(x=>x.have>=x.amount)}
}
export function awaken(s:Grove,i:number,gift:1|2){
 const price=requirements(s,i,gift)
 if(!price?.ready)return false
 for(const x of price.flasks)s.bottles[x.slot]--
 for(const x of price.items)s.materials[x.k]-=x.amount
 s.beds[i]!.gift=gift
 if(gift===1&&s.cages[bank(i)].target===-1)schedule(s,bank(i))
 return true
}

// Only missing flasks are prepared, and only with ordinary butterflies.
export function giftPlan(s:Grove,i:number,gift:number){
 const cost=requirements(s,i,gift)
 return cost&&planMissing(s,cost.flasks)
}
function planMissing(s:Grove,flasks:{id:number,slot:number}[]){
 const ids=flasks.filter(x=>x.slot<0&&!pending(s,x.id)).map(x=>x.id)
 const payment=seriesCost(s,ids)
 return payment?{ids,...payment}:null
}
export function prepareGift(s:Grove,i:number,gift:number){
 const plan=giftPlan(s,i,gift)
 return !!plan&&series(s,plan.ids)
}

export function mutationCost(s:Grove,x:NonNullable<ReturnType<typeof secret>>){
 const flasks=x.vials.map(r=>({id:r,slot:oldest(s,r)}))
 const have=s.materials[x.material]
 return {have,flasks,ready:have>=fee&&flasks.every(v=>v.slot>=0)}
}
export function mutationPlan(s:Grove,i:number,id:number){
 const p=s.beds[i],x=secret(id)
 if(!p||p.mutation||!x||!unlocked(s,p,id))return null
 return planMissing(s,mutationCost(s,x).flasks)
}
export function prepareMutation(s:Grove,i:number,id:number){
 const plan=mutationPlan(s,i,id)
 return !!plan&&series(s,plan.ids)
}
export function mutate(s:Grove,i:number,id:number){
 const p=s.beds[i],x=secret(id)
 if(!p||p.mutation||!x||!unlocked(s,p,id))return false
 const cost=mutationCost(s,x)
 if(!cost.ready)return false
 for(const f of cost.flasks)s.bottles[f.slot]--
 s.materials[x.material]-=fee
 p.mutation=id
 return true
}
