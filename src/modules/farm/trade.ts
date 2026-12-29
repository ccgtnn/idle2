import {protectedStock} from './automation'
import {finishSpecial} from './special-orders'
import {goods,slots,type Basket} from './catalog'
import {hasMastery} from './mastery'
import {hasBranch} from './progression'
import {contractById,acceptContract,contractLoad,finishesContract,finishContractShipment,previewGuildBonus} from './guild'
import {orders,orderCount,orderAt} from './orders'
import {quote} from './season'
import {stat,canSpend,spend,autoCanSpend} from './inventory'
import {type Economy as E,type Route} from './economy-state'
import type {FarmEvent} from './events'

export const travelTime=(e:E)=>Math.max(35,[90,90,90,85,80,75,70,65,60,55][e.levels.cart]-(hasBranch(e,'cart','iv','b')?15:0))
export function shipmentQuote(e:E,b:Basket){
 const amount=quote(e.season,b)
 return hasBranch(e,'cart','vii','a')?Math.floor(amount*11/10):amount
}
export const orderBonus=(e:E,bonus:number)=>hasBranch(e,'cart','vii','b')?Math.floor(bonus*3/2):bonus
export function ship(e:E,b:Basket){
 if(e.trip)return 'Повозка в пути'
 const size=canSpend(e,b)?slots(b):0
 if(!size||size>stat(e,'cart'))return 'Проверь количество товаров'
 const cargo={...b}
 e.payment=shipmentQuote(e,cargo);spend(e,cargo);e.cargo=cargo;e.trip=e.tripTotal=travelTime(e)
 return ''
}
export function deliver(e:E,index:number){
 if(!Number.isSafeInteger(index)||index<0)return 'Нет такого заказа'
 const order=orders(e.completed,e.levels.cart)[index]
 if(!order)return 'Нет такого заказа'
 const error=ship(e,order.cost)
 if(error)return error
 e.payment+=orderBonus(e,order.bonus)
 e.delivery=index
 return ''
}
export function guildBonus(e:E,id:string){
 const c=contractById(id)
 return c?previewGuildBonus(e,c,orderBonus(e,c.bonus),hasMastery(e,'cart','b')):0
}
export function startContract(e:E,id:string){return acceptContract(e,id,guildBonus(e,id))}
export function guildCargo(e:E){return contractLoad(e,stat(e,'cart'))}
export function guildPayment(e:E,b:Basket){
 return shipmentQuote(e,b)+(finishesContract(e,b)?e.guild.active!.bonus:0)
}
export function shipContract(e:E){
 if(!e.guild.active)return 'Нет активного контракта'
 if(e.trip)return 'Повозка в пути'
 return dispatchContract(e,guildCargo(e))
}
function dispatchContract(e:E,b:Basket){
 if(!e.guild.active)return 'Нет активного контракта'
 if(!slots(b))return 'Нет нужных товаров для поставки'
 const total=guildPayment(e,b),error=ship(e,b)
 if(error)return error
 e.payment=total;e.guild.active.shipping=true
 return ''
}
export function setRoute(e:E,kind:Route['kind'],cargo:Basket={}){
 if(kind!=='repeat'&&kind!=='orders'&&kind!=='off')return 'Нет такого маршрута'
 if(kind==='off'){e.route={kind};return ''}
 if(e.levels.cart<1||kind==='orders'&&e.levels.cart<2)return 'Нужен следующий уровень повозки'
 if(kind==='repeat'){
  const size=canSpend(e,cargo)?slots(cargo):0
  if(!size||size>stat(e,'cart'))return 'Выбери доступный груз'
  e.route={kind,cargo:{...cargo}}
 }else e.route={kind}
 return ''
}
export function autoTrade(e:E){
 // A returned cart is visible at the dock for a second; manual dispatch is never blocked.
 if(e.trip||e.routeDelay||e.levels.cart<1)return
 if(e.guild.auto&&e.guild.active&&e.levels.cart>=6){
  const b=contractLoad(e,stat(e,'cart'),k=>protectedStock(e,k))
  if(slots(b)&&(slots(b)===stat(e,'cart')||finishesContract(e,b))){dispatchContract(e,b);return}
 }
 if(e.route.kind==='repeat'){if(autoCanSpend(e,e.route.cargo))ship(e,e.route.cargo)}
 else if(e.route.kind==='orders'&&e.levels.cart>=2){
  const count=orderCount(e.levels.cart),limit=stat(e,'cart')
  let choice=-1,best=-1
  for(let i=0;i<count;i++){
   const {cost,bonus}=orderAt(e.completed,i)
   if(!autoCanSpend(e,cost)||slots(cost)>limit)continue
   const total=shipmentQuote(e,cost)+orderBonus(e,bonus)
   if(total>best){best=total;choice=i}
  }
  if(choice!==-1)deliver(e,choice)
 }
}
export function advanceTrade(e:E,events?:FarmEvent[]){
 let sum=0
 if(e.trip&&!--e.trip){
  if(e.delivery!==null){while(e.completed.length<=e.delivery)e.completed.push(0);e.completed[e.delivery]++;e.delivery=null}
  finishSpecial(e)
  finishContractShipment(e,e.cargo)
  sum=e.payment;e.payment=0
  e.money+=sum;e.revenue+=sum
  for(const k of goods)if(e.cargo[k])e.sold[k]=(e.sold[k]??0)+e.cargo[k]!
  e.trips++;e.cargo={};e.routeDelay=10
  events?.push({kind:'sale',amount:sum})
 }
 return sum
}
