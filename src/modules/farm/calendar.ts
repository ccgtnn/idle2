import {goods,recipes,type Item,type Basket,type Site} from './catalog'

// The calendar uses simulation ticks, not real-world dates or weather RNG.
export const seasonTicks=1800
export const seasons=[
 {key:'spring',name:'Весна',title:'Посевная Фелларии',icon:22,base:40,description:'Вырастить и продать урожай'},
 {key:'summer',name:'Лето',title:'Летняя ярмарка',icon:9,base:55,description:'Собрать продукцию стада и отвезти грузы'},
 {key:'autumn',name:'Осень',title:'Фестиваль ремёсел',icon:63,base:85,description:'Изготовить и продать изделия мастерских'},
 {key:'winter',name:'Зима',title:'Зимний обоз',icon:68,base:110,description:'Выполнить поставки и получить выручку'}
] as const
export type SeasonKey=typeof seasons[number]['key']
const prepared=goods.filter(k=>!!recipes[k])
const sum=(b:Basket,keys:readonly Item[])=>keys.reduce((n,k)=>n+(b[k]??0),0)
export type CalendarMetrics={wheat:number,grainTrade:number,livestock:number,trips:number,crafted:number,preparedSold:number,orders:number,contracts:number,revenue:number}
export const emptySeasonMetrics=():CalendarMetrics=>({wheat:0,grainTrade:0,livestock:0,trips:0,crafted:0,preparedSold:0,orders:0,contracts:0,revenue:0})
type Receipt={index:number,tier:number,coins:number,tick:number}
export const calendarState=()=>({gathered:{} as Basket,calendar:{index:0,tier:0,baseline:emptySeasonMetrics(),receipts:[] as Receipt[]}})
type Yard=ReturnType<typeof calendarState>&{tick:number,money:number,revenue:number,levels:Record<Site,number>,trips:number,completed:number[],guild:{receipts:unknown[]},sold:Basket,crafted:Basket}
const grain=['wheat','flour','fineFlour','malt','grainMix'] as const
const livestock=['egg','milk','sapphireEgg','lunarMilk'] as const
const metrics={
 wheat:(s:Yard)=>s.gathered.wheat??0,
 grainTrade:(s:Yard)=>sum(s.sold,grain),
 livestock:(s:Yard)=>sum(s.gathered,livestock),
 trips:(s:Yard)=>s.trips,
 crafted:(s:Yard)=>sum(s.crafted,prepared),
 preparedSold:(s:Yard)=>sum(s.sold,prepared),
 orders:(s:Yard)=>s.completed.reduce((n,k)=>n+k,0),
 contracts:(s:Yard)=>s.guild.receipts.length,
 revenue:(s:Yard)=>s.revenue
} satisfies Record<keyof CalendarMetrics,(s:Yard)=>number>
export function seasonMetrics(s:Yard):CalendarMetrics{
 const snapshot=emptySeasonMetrics()
 for(const key of Object.keys(metrics) as (keyof CalendarMetrics)[])snapshot[key]=metrics[key](s)
 return snapshot
}
type Criterion={key:keyof CalendarMetrics,label:string,target:number}
const c=(key:keyof CalendarMetrics,label:string,target:number):Criterion=>({key,label,target})
const tasks:readonly (readonly (readonly Criterion[])[])[]=[
 [[c('wheat','Пшеницы собрано',12)],[c('grainTrade','Зерна и продуктов помола продано',6)]],
 [[c('livestock','Яиц и молока собрано',16)],[c('trips','Рейсов завершено',3)]],
 [[c('crafted','Изделий готово',12)],[c('preparedSold','Изделий продано',6)]],
 [[c('orders','Обычных заказов доставлено',4),c('contracts','Крупных контрактов завершено',1)],[c('revenue','Выручка, монет',400)]]
]
const scales=[1,2,3],prizes=[1,3,6]
export const seasonTier=(cartLevel:number)=>cartLevel>=6?2:cartLevel>=3?1:0
export const seasonPrize=(index:number,tier:number)=>seasons[index%4].base*prizes[tier]
export const seasonRemaining=(s:Yard)=>Math.max(0,(s.calendar.index+1)*seasonTicks-s.tick)
export function seasonGoals(s:Yard){
 const {index,tier,baseline,receipts}=s.calendar
 const def=seasons[index%4],scale=scales[tier]
 const rows=tasks[index%4].map(row=>{
  const alternatives=row.map(x=>{
   const target=x.target*scale
   return {...x,target,current:Math.min(target,Math.max(0,metrics[x.key](s)-baseline[x.key]))}
  })
  return {alternatives,done:alternatives.some(x=>x.current>=x.target),fraction:Math.max(...alternatives.map(x=>x.current/x.target))}
 })
 return {def,index,year:Math.floor(index/4)+1,tier,rows,prize:seasonPrize(index,tier),
  done:rows.every(r=>r.done),fraction:rows.reduce((n,r)=>n+r.fraction,0)/rows.length,
  receipt:receipts[receipts.length-1]?.index===index?receipts[receipts.length-1]:undefined}
}
export function calendarProgress(s:Yard){return {...seasonGoals(s),remaining:seasonRemaining(s)}}
// Receipts and the wallet are committed together, and each ordinal can be paid only once.
export function settleCalendar(s:Yard){
 const {index,tier,baseline,receipts}=s.calendar
 if(receipts[receipts.length-1]?.index===index)return
 const scale=scales[tier]
 // The tick needs only a yes/no decision, not view-model rows and labels.
 if(!tasks[index%4].every(row=>row.some(c=>metrics[c.key](s)-baseline[c.key]>=c.target*scale)))return
 const receipt={index,tier,coins:seasonPrize(index,tier),tick:s.tick}
 s.calendar.receipts.push(receipt);s.money+=receipt.coins
 return receipt
}
export function calendarBoundary(s:Yard,nextTick:number){
 const index=Math.floor(nextTick/seasonTicks)
 if(index<=s.calendar.index)return
 // Account for manual actions after the last tick of the old season.
 settleCalendar(s)
 s.calendar.index=index
 s.calendar.tier=seasonTier(s.levels.cart)
 s.calendar.baseline=seasonMetrics(s)
}
export const currentSeason=(s:ReturnType<typeof calendarState>)=>seasons[s.calendar.index%4]
export function seasonCollection(s:ReturnType<typeof calendarState>){
 const counts=[0,0,0,0]
 for(const r of s.calendar.receipts)counts[r.index%4]++
 return {counts,sets:Math.min(...counts),total:s.calendar.receipts.length}
}
