export const goods = ['egg','milk','wheat','flour','cheese','cake','bread','pie','fox','bear','twins','nectar','amber','fineFlour','malt','grainMix','butter','agedCheese','creamCheese','bun','maltBread','feastPie','sapphireEgg','lunarMilk','meadowHoney','buckwheatHoney','lindenHoney','honeyCake','honeyBread','honeyTart'] as const
export type Item = typeof goods[number]
export type Basket = Partial<Record<Item,number>>
export const products: Record<Item,[string,number,number]> = {
 egg:['Яйца',10,9], milk:['Молоко',22,19], wheat:['Пшеница',8,22],
 flour:['Мука',24,23], cheese:['Сыр',60,20], cake:['Кекс',35,10],
 bread:['Хлеб',54,63], pie:['Сырный пирог',128,64],
 twins:['Двойное яйцо',20,90], nectar:['Золотое молоко',40,91], amber:['Янтарный колос',16,92],
 fox:['Лиса',32,43], bear:['Медведь',55,44],
 fineFlour:['Отборная мука',44,93], malt:['Солод',58,94], grainMix:['Зерновая смесь',132,95],
 butter:['Масло',90,96], agedCheese:['Выдержанный сыр',132,97], creamCheese:['Сливочный сыр',300,98],
 bun:['Плетёнка',72,99], maltBread:['Солодовый хлеб',122,100], feastPie:['Праздничный пирог',535,101],
 sapphireEgg:['Сапфировое яйцо',26,102], lunarMilk:['Лунное молоко',45,103],
 meadowHoney:['Луговой мёд',24,104], buckwheatHoney:['Гречишный мёд',42,105], lindenHoney:['Липовый мёд',64,106],
 honeyCake:['Медовый кекс',52,107], honeyBread:['Гречишная коврижка',106,108], honeyTart:['Липовый торт',268,109]
}
export const buildings = {
 well:['Колодец',0,16,15,'Запас воды',6,9,12,15,18,21,24,28,32,36],
 store:['Склад',1,50,15,'Мест',12,18,26,34,42,52,64,78,94,112],
 cart:['Повозка',2,84,15,'Груз',4,7,10,13,16,20,24,28,33,40],
 oven:['Пекарня',3,12,36,'Скорость, %',100,150,200,225,250,280,310,345,380,420],
 mill:['Мельница',61,88,36,'Скорость, %',100,150,200,225,250,280,310,345,380,420],
 dairy:['Сыроварня',21,12,59,'Скорость, %',100,150,200,225,250,280,310,345,380,420]
} as const
export type Site=keyof typeof buildings
export const sites=Object.keys(buildings) as Site[]
const prices:Record<Site,[number,number]>={
 well:[30,70],store:[45,90],cart:[60,120],
 mill:[25,55],dairy:[40,80],oven:[50,100]
}
export const maxLevel=9
const growth=[1.65,2.35,3.2,5,8.5,13,19]
export function upgradeCost(b:Site,level:number){
 if(!Number.isInteger(level)||level<0||level>=maxLevel)return 0
 return level<2?prices[b][level]:Math.round(prices[b][1]*growth[level-2]/5)*5
}
export const baseStat=(b:Site,level:number)=>Number(buildings[b][5+level])
export type WorkshopSite='oven'|'mill'|'dairy'
export const workshops=['oven','mill','dairy'] as const
export type Recipe={site:WorkshopSite,cost:Basket,output:Item,seconds:number,unlock?:number,apiary?:1|2|3}
export const recipes: Record<string,Recipe>={
 cake:{site:'oven',cost:{egg:2},output:'cake',seconds:7},
 bread:{site:'oven',cost:{flour:1,egg:1},output:'bread',seconds:8},
 pie:{site:'oven',cost:{cheese:1,flour:1,egg:1},output:'pie',seconds:10},
 flour:{site:'mill',cost:{wheat:2},output:'flour',seconds:6},
 cheese:{site:'dairy',cost:{milk:2},output:'cheese',seconds:9},
 fineFlour:{site:'mill',cost:{wheat:1,flour:1},output:'fineFlour',seconds:8,unlock:3},
 malt:{site:'mill',cost:{wheat:2,flour:1},output:'malt',seconds:10,unlock:6},
 grainMix:{site:'mill',cost:{wheat:1,fineFlour:1,malt:1},output:'grainMix',seconds:13,unlock:8},
 butter:{site:'dairy',cost:{milk:3},output:'butter',seconds:12,unlock:3},
 agedCheese:{site:'dairy',cost:{milk:2,cheese:1},output:'agedCheese',seconds:14,unlock:6},
 creamCheese:{site:'dairy',cost:{milk:1,butter:1,agedCheese:1},output:'creamCheese',seconds:16,unlock:8},
 bun:{site:'oven',cost:{fineFlour:1,egg:1},output:'bun',seconds:10,unlock:3},
 maltBread:{site:'oven',cost:{malt:1,flour:1,egg:1},output:'maltBread',seconds:12,unlock:6},
 feastPie:{site:'oven',cost:{grainMix:1,creamCheese:1,egg:1},output:'feastPie',seconds:19,unlock:8},
 honeyCake:{site:'oven',cost:{meadowHoney:1,egg:1},output:'honeyCake',seconds:9,apiary:1},
 honeyBread:{site:'oven',cost:{buckwheatHoney:1,flour:1,egg:1},output:'honeyBread',seconds:12,unlock:3,apiary:2},
 honeyTart:{site:'oven',cost:{lindenHoney:1,butter:1,fineFlour:1,egg:1},output:'honeyTart',seconds:16,unlock:6,apiary:3}
}
export const count=(b:Basket)=>goods.reduce((n,k)=>n+(b[k]??0),0)
export const value=(b:Basket)=>goods.reduce((n,k)=>n+(b[k]??0)*products[k][1],0)

export const space=(k:Item)=>k==='bear'?3:k==='fox'?2:1
export const slots=(b:Basket)=>goods.reduce((n,k)=>n+(b[k]??0)*space(k),0)
