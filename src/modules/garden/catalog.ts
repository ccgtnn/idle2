// Each cultivar is encoded as species * 5 + tier. Names and timings are data.
export const species=[
 {name:'Роза',names:['Алая','Рассветная','Лазурная','Лунная','Звёздная'],growth:18},
 {name:'Тюльпан',names:['Розовый','Персиковый','Винный','Сапфировый','Солнечный'],growth:16},
 {name:'Ромашка',names:['Полевая','Кремовая','Розовая','Серебряная','Небесная'],growth:14},
 {name:'Лаванда',names:['Лиловая','Нежная','Сиреневая','Сумеречная','Северное сияние'],growth:21},
 {name:'Бархатцы',names:['Золотые','Медовые','Коралловые','Рубиновые','Солнечная корона'],growth:19},
 {name:'Гортензия',names:['Голубая','Перламутровая','Малиновая','Аметистовая','Небесная'],growth:24},
 {name:'Лилия',names:['Белая','Кремовая','Розовая','Лунная','Звёздная'],growth:26},
 {name:'Ирис',names:['Фиолетовый','Лавандовый','Лазурный','Сумеречный','Радужный'],growth:22},
] as const
export const tiers=['Обычный','Необычный','Редкий','Эпический','Легендарный'] as const
export const tierColors=['#d4dbc3','#bce6aa','#9ad9ff','#dcb6ff','#ffd687'] as const
export const total=species.length*tiers.length
export const variants=Array.from({length:total},(_,i)=>i)
export const specie=(id:number)=>Math.floor(id/5)
export const tier=(id:number)=>id%5
export const label=(id:number)=>species[specie(id)].name+' · '+species[specie(id)].names[tier(id)]
export const growMs=(id:number)=>(species[specie(id)].growth+tier(id)*7)*1000
export const harvestMs=(id:number)=>(24+tier(id)*5)*1000
export const harvestCoins=(id:number)=>7+tier(id)*4
export const seedPrice=(id:number)=>12+specie(id)*2
export const ornaments=[{name:'Цветочная мозаика',price:10},{name:'Садовый фонарь',price:24},{name:'Скамейка',price:35},{name:'Фонтан',price:60}] as const
// Expand outward from the two central rows without shifting existing plots.
const plotOrder=[4,5,6,7,8,9,10,11,0,1,2,3,12,13,14,15]
export const unlocked=(capacity:number,i:number)=>Number.isInteger(i)&&i>=0&&plotOrder.indexOf(i)>=0&&plotOrder.indexOf(i)<capacity
export const expansionPrice=(n:number)=>n===8?90:n===12?180:0

// Separate paved locations. Coordinates are anchored to the illustrated path.
export const decorSlots=[
 {name:'Верхняя мозаика',decor:0,x:50,y:27.5},
 {name:'Нижняя мозаика',decor:0,x:50,y:65},
 {name:'Верхний фонарь',decor:1,x:46.2,y:41.8},
 {name:'Нижний фонарь',decor:1,x:55.9,y:60},
 {name:'Левая скамейка',decor:2,x:39.8,y:47.7},
 {name:'Правая скамейка',decor:2,x:60.2,y:47.7},
 {name:'Центральный фонтан',decor:3,x:50,y:86.5},
] as const
export const decorOffset=16
export const decorIndex=(i:number)=>Number.isInteger(i)&&i>=decorOffset&&i<decorOffset+decorSlots.length?i-decorOffset:-1
export const decorAllowed=(i:number,id:number)=>decorIndex(i)>=0&&decorSlots[decorIndex(i)].decor===id
export const exhibitionCount=5
