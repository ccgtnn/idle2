import type {Basket} from './catalog'

type Order={name:string,cost:Basket,bonus:number}
const offers:Order[][]=[
 [
  {name:'Завтрак',cost:{egg:3},bonus:5},
  {name:'На мельницу',cost:{wheat:3},bonus:5},
  {name:'В дорогу',cost:{egg:2,wheat:2},bonus:7}
 ],
 [
  {name:'К чаю',cost:{cake:1,egg:1},bonus:9},
  {name:'Свежая выпечка',cost:{bread:1},bonus:11},
  {name:'Запас муки',cost:{flour:2},bonus:10}
 ],
 [
  {name:'Сырная лавка',cost:{cheese:1},bonus:13},
  {name:'Праздник',cost:{pie:1},bonus:28},
  {name:'Для трактира',cost:{bread:1,milk:1},bonus:16}
 ],
 [
  {name:'Снабжение пекарей',cost:{fineFlour:2},bonus:16},
  {name:'Утренние плетёнки',cost:{bun:2},bonus:23},
  {name:'Масляная лавка',cost:{butter:1},bonus:17}
 ],
 [
  {name:'Солод для пивовара',cost:{malt:2},bonus:22},
  {name:'Трактирная выпечка',cost:{maltBread:2},bonus:40},
  {name:'Зрелые сыры',cost:{agedCheese:2},bonus:46}
 ],
 [
  {name:'Фирменная смесь',cost:{grainMix:2},bonus:42},
  {name:'Деликатесная лавка',cost:{creamCheese:1},bonus:54},
  {name:'Большой праздник',cost:{feastPie:1},bonus:90}
 ]
]
export const orderCount=(level:number)=>level>=8?6:level>=6?5:level>=3?4:3
export function orderAt(done:number[],i:number){
 const list=offers[i]
 return list[(done[i]??0)%list.length]
}
export function orders(done:number[],cartLevel=0){
 return Array.from({length:orderCount(cartLevel)},(_,i)=>orderAt(done,i))
}
