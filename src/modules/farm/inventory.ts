import {keepsMinimum} from './automation'
import {keepsSpecial} from './special-orders'
import {goods,products,space,type Basket,type Item,type Site} from './catalog'
import {statAt,hasBranch} from './progression'
import {contractReserve} from './guild'
import type {Economy as E} from './economy-state'

export function stat(e:E,b:Site){return statAt(e,b)}
export function storageSpace(e:E,k:Item){return Math.max(1,space(k)-(hasBranch(e,'store','iv','b')?1:0))}
export function storageSlots(e:E,b:Basket){
 let total=0
 for(const k of goods){
  const qty=b[k]
  if(qty)total+=qty*storageSpace(e,k)
 }
 return total
}
export const used=(e:E)=>storageSlots(e,e.stock)+Object.values(e.jobs).reduce((n,j)=>n+j.qty,0)+Object.values(e.waiting).reduce((n,q)=>n+q.reduce((m,b)=>m+b.qty,0),0)
// Commands must never put a key into cargo that the snapshot reader will reject.
function validAmounts(b:Basket,stock?:Basket){
 if(!b||typeof b!=='object'||Array.isArray(b))return false
 const proto=Object.getPrototypeOf(b)
 if(proto!==Object.prototype&&proto!==null)return false
 for(const k of Object.keys(b) as Item[]){
  const n=b[k]!
  if(!Object.hasOwn(products,k)||!Number.isSafeInteger(n)||n<0||stock&&n>(stock[k]??0))return false
 }
 return true
}
export function canSpend(e:E,b:Basket){
 return validAmounts(b,e.stock)
}
export function spend(e:E,b:Basket){
 for(const k of goods) if(b[k])e.stock[k]=(e.stock[k]??0)-b[k]!
}
// Visits use the same stock and capacity checks as regular production.
export function exchangeError(e:E,cost:Basket,received:Basket,coins:number){
 if(!Number.isSafeInteger(coins)||coins<0||!validAmounts(received))return 'Некорректное предложение'
 if(e.money<coins)return 'Не хватает '+(coins-e.money)+' мон.'
 if(!canSpend(e,cost))return 'Не хватает товаров'
 if(used(e)-storageSlots(e,cost)+storageSlots(e,received)>stat(e,'store'))return 'Недостаточно места на складе'
 return ''
}
export function exchange(e:E,cost:Basket,received:Basket,coins:number){
 const error=exchangeError(e,cost,received,coins)
 if(error)return error
 e.money-=coins;spend(e,cost)
 for(const k of goods)if(received[k])e.stock[k]=(e.stock[k]??0)+received[k]!
 return ''
}
const reservedGoods=['egg','milk','wheat','flour','cheese','fineFlour','malt','grainMix','butter','agedCheese','creamCheese'] as const
export function respectsContract(e:E,b:Basket){
 if(!keepsMinimum(e,b)||!keepsSpecial(e,b))return false
 const reserved=contractReserve(e)
 return goods.every(k=>!(b[k]??0)||(e.stock[k]??0)-(b[k]??0)>=(reserved[k]??0))
}
export function autoCanSpend(e:E,b:Basket){
 return canSpend(e,b)&&respectsContract(e,b)&&(!hasBranch(e,'store','vii','a')||reservedGoods.every(k=>!(b[k]??0)||(e.stock[k]??0)-(b[k]??0)>=2))
}
