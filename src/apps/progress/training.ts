import {action,advance,ids,validate,type Id,type Progress} from '../../modules/heroes'
import {credit,pay,type Wallet,type Item} from '../../modules/inventory/wallet'
import type {Party} from './recruit'

// Idle I, without cabin discounts. Keep v1 rates stable for archive replay.
const rates={gold:120,xp:80,essence:12,growth:1.07}
export function plan(id:Id,p:Progress,chapter:number){
 validate(id,p)
 if(!Number.isSafeInteger(chapter)||chapter<1)throw Error('Неверная глава')
 const kind=action(p)
 if(kind==='limit')return
 // Retain v1 prices through level 100, then grow linearly without exponent overflow.
 const scale=1.05**(Math.min(100,p.level)-1)*(1+Math.max(0,p.level-100)*.05)
 const factor=Math.min(1e10,rates.growth**(chapter-1)*scale)
 const cost:Wallet=kind==='break'?{essence:Math.ceil(rates.essence*factor*20)}:
  {xp:Math.ceil(rates.xp*factor*2.4*1.45),gold:Math.ceil(rates.gold*factor*2.4*.65)}
 if(!Object.values(cost).every(Number.isSafeInteger))throw Error('Цена вне диапазона')
 return {kind,cost,next:advance(id,p)}
}
export const quantities=[1,5,10,'max'] as const
export type Quantity=typeof quantities[number]
export function preview(id:Id,p:Progress,chapter:number,wallet:Wallet,quantity:Quantity){
 if(!quantities.includes(quantity))throw Error('Неизвестный размер пакета')
 const first=plan(id,p,chapter)
 if(!first||first.kind==='break'||quantity===1)return first
 // Keep the first step visible even when unaffordable, so the UI can show the deficit.
 let result=first
 const limit=quantity==='max'?10:quantity
 for(let i=1;i<limit;i++){
  const step=plan(id,result.next,chapter)
  if(step?.kind!=='level')break
  const cost=credit(result.cost,step.cost)
  if(quantity==='max'&&Object.entries(cost).some(([key,n])=>(wallet[key as Item]??0)<n))break
  result={kind:'level',cost,next:step.next}
 }
 return result
}
export const trainingKey=(id:Id,chapter:number,at:number,quantity:Quantity=1)=>
 (quantity===1?['train',1,id,chapter,at]:['train',2,id,chapter,at,quantity]).join('/')
export function train(s:{party?:Party,wallet:Wallet},id:Id,chapter:number,at:number,quantity:Quantity=1){
 const p=s.party?.book[id]
 if(!s.party||!ids.includes(id)||!p)throw Error('Героиня ещё не получена')
 if(!Number.isSafeInteger(at)||at<0)throw Error('Неверное время')
 const step=preview(id,p,chapter,s.wallet,quantity)
 if(!step)throw Error('Достигнут предел уровня')
 const {kind,cost,next}=step
 if(kind==='break'&&quantity!==1)throw Error('Подтвердите прорыв отдельно')
 s.wallet=pay(s.wallet,cost)
 s.party.book[id]=next
 const receipt={id,chapter,at,kind,cost,from:p.level,to:next.level}
 return quantity===1?{type:'train' as const,version:1 as const,...receipt}:
  {type:'train' as const,version:2 as const,quantity,...receipt}
}
export type Training=ReturnType<typeof train>
