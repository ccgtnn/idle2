import {items as atlas,skillBook} from './art'
// Only earned quantities. The sandbox's opening amounts and copy counters stay outside.
export const catalog={
 crystals:['Кристаллы',11],gold:['Золото',10],xp:['Опыт героинь',9],essence:['Эссенция',13],wood:['Древесина',15],
 gift:['Подарок',24],capsule:['Капсула времени',4],ticket_normal:['Билет призыва',6],
 ticket_gold:['Золотой билет',5],skill_book:['Книга навыков',null],chest_sr:['Сундук SR',1],chest_ssr:['Сундук SSR',0]
} as const
export type Item=keyof typeof catalog
export type Wallet=Partial<Record<Item,number>>
export function icon(id:Item){
 const tile=catalog[id][1]
 if(tile===null)return {backgroundImage:'url('+skillBook+')',backgroundSize:'100% 100%'}
 return {backgroundImage:'url('+atlas+')',backgroundPosition:(tile%5*25)+'% '+Math.floor(tile/5)*25+'%'}
}
export function credit(balance:Wallet,amounts:Wallet){
 const next={...balance}
 for(const id of Object.keys(amounts) as Item[]){
  const n=amounts[id]!,total=(next[id]??0)+n
  if(!Object.hasOwn(catalog,id)||!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(total))throw Error('Неверное начисление')
  if(n)next[id]=total
 }
 return next
}

export function pay(wallet:Wallet,cost:Wallet):Wallet{
 const result={...wallet}
 for(const item of Object.keys(cost) as Item[]){
  const value=cost[item]!
  if(!Object.hasOwn(catalog,item)||!Number.isSafeInteger(value)||value<0||(wallet[item]??0)<value)
   throw Error('Недостаточно ресурсов')
  if(value)result[item]=wallet[item]!-value
 }
 return result
}
