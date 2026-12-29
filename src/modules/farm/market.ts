import {protectedStock} from './automation'
import {goods,space,type Item,type Basket} from './catalog'
import {unitPrice} from './season'
import {stat} from './inventory'
import type {Economy} from './economy-state'

// Bounded knapsack across the actual cart capacity. Plan against current prices without reserving or selling stock.
export function bestLoad(s:Economy):Basket{
 if(s.trip)return {}
 const cap=stat(s,'cart')
 // A row stores just the number of this product in the winning load at each capacity.
 // Descending updates spend each unit at most once. Strict comparison keeps earlier ties.
 const prices=new Float64Array(cap+1)
 const rows:{item:Item,taken:Uint8Array}[]=[]
 for(const item of goods){
  if(!s.stock[item])continue
  const size=space(item),price=unitPrice(s.season,item)
  const n=Math.min(s.stock[item]!-protectedStock(s,item),Math.floor(cap/size))
  if(n<=0)continue
  const taken=new Uint8Array(cap+1)
  for(let i=0;i<n;i++)for(let j=cap;j>=size;j--){
   const offer=prices[j-size]+price
   if(offer>prices[j]){
    prices[j]=offer
    taken[j]=taken[j-size]+1
   }
  }
  rows.push({item,taken})
 }
 const load:Basket={}
 let remaining=cap
 for(let i=rows.length-1;i>=0&&remaining;i--){
  const {item,taken}=rows[i],qty=taken[remaining]
  if(qty){load[item]=qty;remaining-=qty*space(item)}
 }
 // The public basket keeps catalogue order, including for deterministic exports.
 const result:Basket={}
 for(const item of goods)if(load[item])result[item]=load[item]
 return result
}
