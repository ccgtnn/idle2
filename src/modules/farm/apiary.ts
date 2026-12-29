import {apiaryLevel,apiaryCost,honeyTypes,honeyDuration,honeyReady,type ApiaryLevel,type Honey} from './apiary-state'
import {used,stat} from './inventory'
import type {Basket} from './catalog'
import type {Economy} from './economy-state'

type Yard=Economy&{tick:number,campaign:boolean,gathered:Basket}
export function upgradeApiary(s:Yard,target:number){
 if(s.campaign)return 'Пасека доступна на свободной ферме'
 const level=apiaryLevel(s),cost=apiaryCost(s)
 if(!cost||target!==level+1)return 'Этот уровень уже недоступен'
 if(s.money<cost)return 'Не хватает '+(cost-s.money)+' мон.'
 s.money-=cost
 if(!s.apiary)s.apiary={level:1,serial:0,job:null}
 else s.apiary.level=target as ApiaryLevel
 return ''
}
export function honeyError(s:Yard,item:Honey){
 if(s.campaign)return 'Пасека доступна на свободной ферме'
 if(!Object.hasOwn(honeyTypes,item))return 'Нет такого медоноса'
 const def=honeyTypes[item]
 if(!s.apiary||s.apiary.level<def.level)return 'Нужна пасека уровня '+def.level
 if(s.apiary.job)return 'Дождись урожая и собери мёд'
 if(s.money<def.fee)return 'Не хватает '+(def.fee-s.money)+' мон.'
 if(s.water<def.water)return 'Нужно воды: '+def.water
 return ''
}
export function startHoney(s:Yard,item:Honey){
 const error=honeyError(s,item)
 if(error)return error
 const apiary=s.apiary!,def=honeyTypes[item]
 s.money-=def.fee;s.water-=def.water
 apiary.job={id:++apiary.serial,item,startedAt:s.tick,readyAt:s.tick+honeyDuration(item,s.tick)}
 return ''
}
export function collectHoney(s:Yard,id:number){
 if(s.campaign)return 'Пасека доступна на свободной ферме'
 const a=s.apiary,j=a?.job
 if(!a||!j||j.id!==id)return 'Этот урожай уже недоступен'
 if(!honeyReady(s))return 'Мёд ещё созревает'
 if(used(s)>=stat(s,'store'))return 'Склад заполнен · мёд останется в улье'
 s.stock[j.item]=(s.stock[j.item]??0)+1
 s.gathered[j.item]=(s.gathered[j.item]??0)+1
 a.job=null
 return ''
}
