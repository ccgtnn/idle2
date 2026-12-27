import {goods,space,type Basket} from './catalog'
import {unitPrice} from './season'
import {stat,type economy} from './economy'

// At most ten slots. Plan against current prices without reserving or selling stock.
export function bestLoad(s:ReturnType<typeof economy>):Basket{
 if(s.trip)return {}
 const cap=stat(s,'cart')
 const plans=Array.from({length:cap+1},()=>({price:0,items:{} as Basket}))
 for(const k of goods){
  const size=space(k),price=unitPrice(s.season,k)
  const n=Math.min(s.stock[k]??0,Math.floor(cap/size))
  for(let i=0;i<n;i++)for(let j=cap;j>=size;j--){
   const prev=plans[j-size]
   if(prev.price+price>plans[j].price)
    plans[j]={price:prev.price+price,items:{...prev.items,[k]:(prev.items[k]??0)+1}}
  }
 }
 return plans[cap].items
}
