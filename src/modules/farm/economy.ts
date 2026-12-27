import type {FarmEvent} from './events'
import {season,quote} from './season'
import {goods,products,buildings,recipes,slots,upgradeCost,type Basket,type Site,type Item} from './catalog'
export function economy(){
 return {season:season(),payment:0,money:60,revenue:0,water:5,refill:0,stock:{} as Basket,
 levels:{well:0,store:0,cart:0,oven:0,mill:0,dairy:0},
 jobs:{} as Partial<Record<Site,{ticks:number,duration:number,output:Item}>>,
 trip:0,cargo:{} as Basket}
}
type E=ReturnType<typeof economy>
export function stat(e:E,b:Site){return Number(buildings[b][5+e.levels[b]])}
export const used=(e:E)=>slots(e.stock)+Object.keys(e.jobs).length
export function canSpend(e:E,b:Basket){
 return goods.every(k=>Number.isSafeInteger(b[k]??0)&&(b[k]??0)>=0&&(b[k]??0)<=(e.stock[k]??0))
}
function spend(e:E,b:Basket){
 for(const k of goods) if(b[k])e.stock[k]=(e.stock[k]??0)-b[k]!
}
export function upgrade(e:E,b:Site){
 const price=upgradeCost(b,e.levels[b])
 if(!price)return 'Максимальный уровень'
 if(e.money<price)return 'Не хватает '+(price-e.money)+' мон.'
 e.money-=price;e.levels[b]++
 return ''
}
export function ship(e:E,b:Basket){
 if(e.trip)return 'Повозка в пути'
 if(!slots(b)||slots(b)>stat(e,'cart')||!canSpend(e,b))return 'Проверь количество товаров'
 e.payment=quote(e.season,b);spend(e,b);e.cargo={...b};e.trip=90
 return ''
}
export function duration(e:E,r:typeof recipes[string]){
 const wind=r.site==='mill'&&e.season.active==='wind'
 return Math.ceil(r.seconds*1000/stat(e,r.site)/(wind?2:1))
}
export function craft(e:E,key:string){
 const r=recipes[key]
 if(!r||e.jobs[r.site])return 'Производство занято'
 if(!canSpend(e,r.cost))return 'Нужно ещё · '+goods
  .filter(k=>(r.cost[k]??0)>(e.stock[k]??0))
  .map(k=>products[k][0]+' × '+(r.cost[k]!-(e.stock[k]??0))).join(', ')
 spend(e,r.cost)
 const ticks=duration(e,r)
 e.jobs[r.site]={output:r.output,ticks,duration:ticks}
 return ''
}
export function advance(e:E,events?:FarmEvent[]){
 if(e.refill&&!--e.refill)e.water=stat(e,'well')
 for(const b of Object.keys(e.jobs) as Site[]){
  const job=e.jobs[b]!
  if(!--job.ticks){e.stock[job.output]=(e.stock[job.output]??0)+1;delete e.jobs[b];events?.push({kind:'crafted',site:b,item:job.output})}
 }
 if(e.trip&&!--e.trip){
  const sum=e.payment;e.payment=0
  e.money+=sum;e.revenue+=sum;e.cargo={}
  events?.push({kind:'sale',amount:sum})
  return sum
 }
 return 0
}

export function refill(e:E){
 if(e.refill||e.water>=stat(e,'well'))return 'Колодец уже полон или наполняется'
 e.refill=40
 return ''
}
