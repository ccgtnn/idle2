export const goods = ['egg','milk','wheat','flour','cheese','cake','bread','pie','fox','bear'] as const
export type Item = typeof goods[number]
export type Basket = Partial<Record<Item,number>>
export const products: Record<Item,[string,number,number]> = {
 egg:['Яйца',10,9], milk:['Молоко',22,19], wheat:['Пшеница',8,22],
 flour:['Мука',24,23], cheese:['Сыр',60,20], cake:['Кекс',35,10],
 bread:['Хлеб',54,63], pie:['Сырный пирог',128,64],
 fox:['Лиса',32,43], bear:['Медведь',55,44]
}
export const buildings = {
 well:['Колодец',0,16,15,'Запас воды',6,9,12],
 store:['Склад',1,50,15,'Мест',12,18,26],
 cart:['Повозка',2,84,15,'Груз',4,7,10],
 oven:['Пекарня',3,12,36,'Скорость, %',100,150,200],
 mill:['Мельница',61,88,36,'Скорость, %',100,150,200],
 dairy:['Сыроварня',21,12,59,'Скорость, %',100,150,200]
} as const
export type Site=keyof typeof buildings
export const sites=Object.keys(buildings) as Site[]
const prices:Record<Site,[number,number]>={
 well:[30,70],store:[45,90],cart:[60,120],
 mill:[25,55],dairy:[40,80],oven:[50,100]
}
export const upgradeCost=(b:Site,level:number)=>prices[b][level]
export const recipes: Record<string,{site:'oven'|'mill'|'dairy',cost:Basket,output:Item,seconds:number}>={
 cake:{site:'oven',cost:{egg:2},output:'cake',seconds:7},
 bread:{site:'oven',cost:{flour:1,egg:1},output:'bread',seconds:8},
 pie:{site:'oven',cost:{cheese:1,flour:1,egg:1},output:'pie',seconds:10},
 flour:{site:'mill',cost:{wheat:2},output:'flour',seconds:6},
 cheese:{site:'dairy',cost:{milk:2},output:'cheese',seconds:9}
}
export const count=(b:Basket)=>goods.reduce((n,k)=>n+(b[k]??0),0)
export const value=(b:Basket)=>goods.reduce((n,k)=>n+(b[k]??0)*products[k][1],0)

export const space=(k:Item)=>k==='bear'?3:k==='fox'?2:1
export const slots=(b:Basket)=>goods.reduce((n,k)=>n+(b[k]??0)*space(k),0)
