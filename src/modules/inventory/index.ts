export const groups=['Все','Ресурсы','Сундуки','Билеты','Прочее']
export const rarity=['Обычный','Необычный','Редкий','Эпический','Легендарный']
// The sprite tile is the only positional field. IDs are permanent.
export const items={
 chest_ssr:{tile:0,name:'Сундук героини SSR',grade:4,group:2,start:3,confirmBatch:true,description:'Случайная героиня SSR. В опыте выдаётся тестовая копия.'},
 chest_sr:{tile:1,name:'Сундук героини SR',grade:3,group:2,start:1,confirmBatch:true,description:'В опыте содержит одну тестовую копию SR.'},
 chest_resources:{tile:2,name:'Сундук ресурсов',grade:2,group:2,start:12,confirmBatch:false,description:'Хранит запас древесины и железа.'},
 chest_road:{tile:3,name:'Дорожный сундук',grade:0,group:2,start:34,confirmBatch:false,description:'Монеты для обустройства штаба.'},
 capsule:{tile:4,name:'Капсула времени',grade:3,group:4,start:2,confirmBatch:false,description:'Запас опыта для развития героинь.'},
 ticket_gold:{tile:5,name:'Золотой билет',grade:4,group:3,start:15,confirmBatch:false,description:'Для избранного призыва. Цвет билета не гарантирует редкость героини.'},
 ticket_normal:{tile:6,name:'Билет призыва',grade:2,group:3,start:28,confirmBatch:false,description:'Для обычного призыва. Цвет билета не гарантирует редкость героини.'},
 scroll:{tile:7,name:'Свиток',grade:2,group:4,start:45,confirmBatch:false,description:'Содержит подсказки к древним руинам.'},
 hourglass:{tile:8,name:'Песочные часы',grade:3,group:4,start:6,confirmBatch:false,description:'Ускоряют работу мастерской.'},
 xp:{tile:9,name:'Опыт героинь',grade:4,group:1,start:120,confirmBatch:false,description:'Повышает уровень героини.'},
 gold:{tile:10,name:'Золото',grade:4,group:1,start:1240000,confirmBatch:false,description:'Для покупок и улучшений.'},
 crystals:{tile:11,name:'Кристаллы',grade:2,group:1,start:14850,confirmBatch:false,description:'Редкая валюта Фелларии.'},
 ruby:{tile:12,name:'Рубин',grade:2,group:1,start:350,confirmBatch:false,description:'Для усиления артефактов.'},
 essence:{tile:13,name:'Эссенция',grade:3,group:1,start:48,confirmBatch:false,description:'Для прорыва уровня героини.'},
 forest_stone:{tile:14,name:'Лесный камень',grade:1,group:1,start:112,confirmBatch:false,description:'Для исследований природы.'},
 wood:{tile:15,name:'Древесина',grade:0,group:1,start:1500,confirmBatch:false,description:'Для строительства штаба.'},
 iron:{tile:16,name:'Железо',grade:0,group:1,start:820,confirmBatch:false,description:'Для создания снаряжения.'},
 gears:{tile:17,name:'Шестерни',grade:1,group:1,start:94,confirmBatch:false,description:'Для ремонта механизмов.'},
 chip:{tile:18,name:'Микросхема',grade:2,group:1,start:56,confirmBatch:false,description:'Для восстановления электроники.'},
 battery:{tile:19,name:'Батарея',grade:2,group:1,start:18,confirmBatch:false,description:'Для питания приборов.'},
 flowers:{tile:20,name:'Букет',grade:1,group:4,start:8,confirmBatch:false,description:'Подарок из цветов Фелларии.'},
 chocolate:{tile:21,name:'Шоколад',grade:1,group:4,start:14,confirmBatch:false,description:'Угощение для спутницы.'},
 book:{tile:22,name:'Древняя книга',grade:2,group:4,start:5,confirmBatch:false,description:'Подарок для любительницы истории.'},
 perfume:{tile:23,name:'Духи',grade:3,group:4,start:11,confirmBatch:false,description:'Подарок с ароматом лесных трав.'},
 gift:{tile:24,name:'Подарок',grade:4,group:4,start:3,confirmBatch:false,description:'Внутри лежит закрытый сундук ресурсов.'},
} as const
export type ItemId=keyof typeof items
type RewardId=ItemId|'copy_ssr'|'copy_sr'
export type Bag=Record<RewardId,number>
export const ids=Object.keys(items) as ItemId[]
export const loot:Partial<Record<ItemId,readonly [RewardId,number][]>>={
 chest_ssr:[['copy_ssr',1]],chest_sr:[['copy_sr',1]],
 chest_resources:[['wood',50],['iron',20]],chest_road:[['gold',100]],
 capsule:[['xp',30]],gift:[['chest_resources',1]]
}
export const label=(id:RewardId)=>id==='copy_ssr'?'Копия SSR':id==='copy_sr'?'Копия SR':items[id].name
export function initial(order:readonly ItemId[]=ids):Bag{
 const bag={copy_ssr:0,copy_sr:0} as Bag
 for(const id of order)bag[id]=items[id].start
 return bag
}
export function unpack(bag:Readonly<Bag>,id:ItemId,n:number):Bag{
 const rewards=loot[id]
 if(!rewards||!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(bag[id])||n>bag[id])throw Error('Недоступное количество')
 const next={...bag}
 next[id]-=n
 for(const [to,amount] of rewards){
  next[to]+=amount*n
  if(!Number.isSafeInteger(next[to]))throw Error('Переполнение')
 }
 return next
}
