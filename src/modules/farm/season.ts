import {type Basket,value,products,type Item} from './catalog'

export const events={
 rain:'Дождь · полив без затрат',
 sun:'Солнце · новые посевы за 4 с',
 wind:'Ветер · новый помол вдвое быстрее',
 fair:'Ярмарка · яйца по 20 монет',
 gold:'Найди золотое яйцо · +15 монет'
}
export type EventKind=keyof typeof events
export function season(){
 return {active:null as EventKind|null,until:0,next:150,seed:17,
  bag:[] as EventKind[],bonus:null as {x:number,y:number}|null}
}
type Season=ReturnType<typeof season>
function draw(f:Season){
 f.seed=f.seed*16807%2147483647
 return f.seed/2147483647
}
export function forecast(f:Season,tick:number){
 if(f.active&&tick>=f.until){f.active=null;f.bonus=null}
 if(tick<f.next)return
 if(!f.bag.length){
  const weather:EventKind[]=draw(f)<.5?['wind','sun']:['sun','wind']
  const visits:EventKind[]=draw(f)<.5?['fair','gold']:['gold','fair']
  f.bag=['rain',visits[0],weather[0],visits[1],weather[1]]
 }
 f.active=f.bag.shift()!
 f.until=tick+160
 f.next=f.until+70+Math.floor(draw(f)*60)
 if(f.active==='gold')f.bonus={x:32+draw(f)*36,y:37+draw(f)*33}
}
export function claimEgg(s:{season:Season,money:number}){
 if(!s.season.bonus)return false
 s.season.bonus=null
 s.season.active=null
 s.money+=15
 return true
}
export const unitPrice=(f:Season,k:Item)=>products[k][1]*(f.active==='fair'&&k==='egg'?2:1)
export const quote=(f:Season,b:Basket)=>value(b)+(b.egg??0)*(unitPrice(f,'egg')-products.egg[1])
