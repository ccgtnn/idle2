import {action,advance,ids,validate,type Id,type Progress} from '../../modules/heroes'
import {pay,type Wallet} from '../../modules/inventory/wallet'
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
export const trainingKey=(id:Id,chapter:number,at:number)=>['train',1,id,chapter,at].join('/')
export function train(s:{party?:Party,wallet:Wallet},id:Id,chapter:number,at:number){
 const p=s.party?.book[id]
 if(!s.party||!ids.includes(id)||!p)throw Error('Героиня ещё не получена')
 if(!Number.isSafeInteger(at)||at<0)throw Error('Неверное время')
 const step=plan(id,p,chapter)
 if(!step)throw Error('Достигнут предел уровня')
 const {kind,cost,next}=step
 s.wallet=pay(s.wallet,cost)
 s.party.book[id]=next
 return {type:'train' as const,version:1,id,chapter,at,kind,cost,from:p.level,to:next.level}
}
export type Training=ReturnType<typeof train>
