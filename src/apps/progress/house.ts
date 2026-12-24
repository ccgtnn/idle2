import {production,price,denominator} from '../../modules/economy/production'
import {credit,pay,type Wallet} from '../../modules/inventory/wallet'
export type Building={level:1|2,at:number,goldCarry:number,woodCarry:number}
export type Command='build'|'collect'|'upgrade'
export type Holding={house?:Building,wallet:Wallet}
const natural=(n:number)=>Number.isSafeInteger(n)&&n>=0
export function validateHouse(h?:Building){
 if(h===undefined)return
 if(!h||![1,2].includes(h.level)||!natural(h.at)||
 ![h.goldCarry,h.woodCarry].every(n=>natural(n)&&n<denominator))throw Error('Повреждены данные дома')
}
export function pending(h:Building,at:number){
 return production(h.level,at-h.at,h.goldCarry,h.woodCarry)
}
export function manage(s:Holding,kind:Command,at:number){
 const h=s.house
 validateHouse(h)
 if(!natural(at)||!['build','collect','upgrade'].includes(kind))throw Error('Неверная операция')
 if((kind==='build')===!!h||kind==='upgrade'&&h?.level!==1)throw Error('Проверьте уровень дома')
 if(h&&at<h.at)throw Error('Время на устройстве отстаёт от последнего сбора')
 const {gold,wood,duration,goldCarry,woodCarry}=h?pending(h,at):production(1,0,0,0)
 if(kind==='collect'&&!gold&&!wood)throw Error('Доход ещё не накопился')
 const earned={gold,wood},cost=kind==='upgrade'?price:{}
 const level=kind==='upgrade'?2:h?.level??1
 s.wallet=pay(credit(s.wallet,earned),cost)
 s.house={level,at,goldCarry,woodCarry}
 return {type:'house' as const,version:1,kind,at,duration,earned,cost,level}
}
export type HouseReceipt=ReturnType<typeof manage>
