import {goods,type Basket,type Item} from './catalog'

export const specialGroups=['Редкости','Мёд','Выпечка'] as const
export type SpecialGroup=typeof specialGroups[number]
type Offer={group:SpecialGroup,name:string,cost:Basket,bonus:number}
export const specialOrders={
 nest:{group:'Редкости',name:'Завтрак великана',cost:{twins:1},bonus:8},
 harvest:{group:'Редкости',name:'Янтарная ярмарка',cost:{amber:1,nectar:1},bonus:22},
 moon:{group:'Редкости',name:'Ночной приём',cost:{sapphireEgg:2,lunarMilk:1},bonus:38},
 meadow:{group:'Мёд',name:'Луговая лавка',cost:{meadowHoney:1},bonus:8},
 dark:{group:'Мёд',name:'Тёмный янтарь',cost:{buckwheatHoney:1,amber:1},bonus:20},
 flight:{group:'Мёд',name:'Три цветения',cost:{meadowHoney:1,buckwheatHoney:1,lindenHoney:1},bonus:46},
 tea:{group:'Выпечка',name:'Чай у пасечника',cost:{honeyCake:1,meadowHoney:1},bonus:24},
 spice:{group:'Выпечка',name:'Пряничная лавка',cost:{honeyBread:1,honeyCake:1},bonus:48},
 gala:{group:'Выпечка',name:'Королевский десерт',cost:{honeyTart:1,honeyBread:1,lunarMilk:1},bonus:126}
} as const satisfies Record<string,Offer>
export type SpecialId=keyof typeof specialOrders
export const specialIds=Object.keys(specialOrders) as SpecialId[]
export const validSpecial=(id:unknown):id is SpecialId=>typeof id==='string'&&Object.hasOwn(specialOrders,id)
export const specialOffer=(id:SpecialId):Offer=>specialOrders[id]
export type SpecialState={
 pinned:SpecialId|null,
 shipping:{id:SpecialId,cartLevel:number}|null,
 done:Partial<Record<SpecialId,number>>
}
export type SpecialOwner={special?:SpecialState}
export function specialState(s:SpecialOwner):SpecialState{
 return s.special??={pinned:null,shipping:null,done:{}}
}
export function pinSpecial(s:SpecialOwner&{campaign:boolean},id:SpecialId|null){
 if(s.campaign||id!==null&&!validSpecial(id))return 'Заказ недоступен'
 if(id&&s.special?.shipping?.id===id)return 'Заказ уже в пути'
 if(id||s.special)specialState(s).pinned=id
 return ''
}
export const specialReserve=(s:SpecialOwner,k:Item)=>s.special?.pinned?specialOffer(s.special.pinned).cost[k]??0:0
export function keepsSpecial(s:SpecialOwner&{stock:Basket},b:Basket){
 return !s.special?.pinned||goods.every(k=>!b[k]||(s.stock[k]??0)-b[k]!>=specialReserve(s,k))
}
export function specialPremium(s:SpecialOwner,id:SpecialId){
 return specialOrders[id].bonus*(s.special?.done[id]?1:2)
}
export function finishSpecial(s:SpecialOwner){
 const state=s.special
 if(!state?.shipping)return
 const {id}=state.shipping
 state.done[id]=(state.done[id]??0)+1
 state.shipping=null
}
