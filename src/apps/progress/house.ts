import {pool,castIds,type Hero} from '../../core/cast'
import type {Party} from './recruit'
import {production,price,denominator} from '../../modules/economy/production'
import {credit,pay,type Wallet} from '../../modules/inventory/wallet'
export type Building={staff?:Hero[],level:1|2,at:number,goldCarry:number,woodCarry:number}
export type Command='assign'|'release'|'build'|'collect'|'upgrade'
export type Holding={party?:Party,house?:Building,wallet:Wallet}
const natural=(n:number)=>Number.isSafeInteger(n)&&n>=0
export function houseKey(kind:Command,at:number,hero?:Hero){
 return 'house/1/'+kind+'/'+at+(hero===undefined?'':'/'+hero)
}
function eligible(id:Hero,party?:Party){
 return castIds.includes(id)&&pool[id].rank==='SSR'&&!!party?.book[id]
}
export function validateHouse(h?:Building,party?:Party){
 if(h===undefined)return
 if(h?.staff!==undefined&&(!Array.isArray(h.staff)||!h.staff.length||h.staff.length>h.level||
  new Set(h.staff).size!==h.staff.length||!Array.from(h.staff).every(id=>eligible(id,party))))
  throw Error('Проверьте помощниц дома')
 if(!h||![1,2].includes(h.level)||!natural(h.at)||
 ![h.goldCarry,h.woodCarry].every(n=>natural(n)&&n<denominator))throw Error('Повреждены данные дома')
}
export function pending(h:Building,at:number){
 return production(h.level,at-h.at,h.goldCarry,h.woodCarry,h.staff?.length)
}
export function manage(s:Holding,kind:Command,at:number,hero?:Hero){
 const h=s.house
 validateHouse(h,s.party)
 if(!natural(at)||!['build','collect','upgrade','assign','release'].includes(kind))throw Error('Неверная операция')
 if((kind==='build')===!!h||kind==='upgrade'&&h?.level!==1)throw Error('Проверьте уровень дома')
 if(h&&at<h.at)throw Error('Время на устройстве отстаёт от последнего сбора')
 const staff=[...(h?.staff??[])]
 if(kind==='assign'||kind==='release'){
  if(!h||!hero||!eligible(hero,s.party))throw Error('Выберите SSR из коллекции')
  if(kind==='assign'){
   if(staff.includes(hero)||staff.length>=h.level)throw Error('Проверьте свободные места')
   staff.push(hero)
  }else{
   if(!staff.includes(hero))throw Error('Героиня уже свободна')
   staff.splice(staff.indexOf(hero),1)
  }
 }else if(hero!==undefined)throw Error('Лишний параметр операции')
 const {gold,wood,duration,goldCarry,woodCarry}=h?pending(h,at):production(1,0,0,0)
 if(kind==='collect'&&!gold&&!wood)throw Error('Доход ещё не накопился')
 const earned={gold,wood},cost=kind==='upgrade'?price:{}
 const level=kind==='upgrade'?2:h?.level??1
 s.wallet=pay(credit(s.wallet,earned),cost)
 s.house={level,at,goldCarry,woodCarry,...(staff.length?{staff}:{})}
 return {type:'house' as const,version:1,kind,...(hero?{hero}:{}),at,duration,earned,cost,level}
}
export type HouseReceipt=ReturnType<typeof manage>
