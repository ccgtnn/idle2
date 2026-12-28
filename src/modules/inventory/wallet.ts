import {items as atlas,skillBook} from './art'
// Only earned quantities. The sandbox's opening amounts and copy counters stay outside.
export const catalog={
 ore:['Руда',14],ingot:['Слиток',16],
 crystals:['Кристаллы',11],gold:['Золото',10],xp:['Опыт героинь',9],essence:['Эссенция',13],wood:['Древесина',15],
 shard:['Осколок героини',null],gift:['Подарок',24],capsule:['Капсула времени',4],ticket_normal:['Билет призыва',6],
 ticket_gold:['Золотой билет',5],skill_book:['Книга навыков',null],chest_sr:['Сундук SR',1],chest_ssr:['Сундук SSR',0]
} as const
export type Item=keyof typeof catalog
export type Wallet=Partial<Record<Item,number>>
export function icon(id:Item){
 if(id==='shard')return {backgroundImage:'url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 50 50%22%3E%3Cpath fill=%22%23d19aff%22 stroke=%22%23ffde99%22 d=%22M6 30L24 3L41 14L27 43Z%22/%3E%3Cpath fill=%22%237549be%22 d=%22M6 30L29 22L41 14L27 43Z%22/%3E%3Cpath fill=%22white%22 d=%22M24 3L29 22L6 30Z%22/%3E%3C/svg%3E")',backgroundSize:'100% 100%'}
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

export const groups=['Все','Ресурсы','Сундуки','Билеты','Прочее'] as const
export const grades=['Обычный','Необычный','Редкий','Эпический','Легендарный']
export const details:Record<Item,[1|2|3|4,0|1|2|3|4,string,string]>={
 ore:[1,2,'Сырьё для ковки, улучшения и переплавки.','Кузница в поселении'],
 ingot:[1,3,'Для повышения редкости экипировки.','Переплавка руды в кузнице'],
 gold:[1,4,'Оплата улучшений в поселении.','Главный дом и Pip-Boy'],
 wood:[1,0,'Строительный материал для улучшения дома.','Главный дом и Pip-Boy'],
 crystals:[1,2,'Валюта Фелларии. Пока можно только копить.','Pip-Boy'],
 xp:[1,4,'Запас опыта для повышения уровня героинь.','Pip-Boy'],
 essence:[1,3,'Материал для прорыва уровня героини.','Pip-Boy'],
 shard:[1,3,'Остаётся после получения копии героини с максимумом звёзд. Пока можно копить.','Алтарь и особые сундуки'],
 gift:[4,4,'Подарок с припасами. Содержимое пока запечатано.','Розыгрыш Pip-Boy'],
 capsule:[4,3,'Капсула с запасом опыта героинь.','Розыгрыш Pip-Boy'],
 skill_book:[4,3,'Книга для развития навыков героини.','Розыгрыш Pip-Boy'],
 chest_sr:[2,3,'Внутри одна героиня SR. Гарант призыва не меняется.','Розыгрыш Pip-Boy'],
 chest_ssr:[2,4,'Внутри одна героиня SSR. Гарант призыва не меняется.','Розыгрыш Pip-Boy'],
 ticket_normal:[3,2,'Один обычный призыв на алтаре.','Розыгрыш Pip-Boy'],
 ticket_gold:[3,4,'Один избранный призыв на алтаре.','Розыгрыш Pip-Boy']
}
export function owned(wallet:Wallet,group=0){
 return (Object.keys(catalog) as Item[]).filter(id=>(wallet[id]??0)>0&&(!group||details[id][0]===group))
}
