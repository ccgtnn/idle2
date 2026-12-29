import {products,type Item,type Basket} from './catalog'
import {breeds,type Breed} from './breed-catalog'
type Metric='gathered'|'crafted'|'sold'
type Criterion={metric:Metric,item:Item,target:number}
type Stats=Record<Metric,Basket>
const target=(metric:Metric,item:Item,n:number):Criterion=>({metric,item,target:n})
export const collections=[
 {id:'poultry',name:'Птичий двор',icon:4,unlock:'Сапфировая курица',goals:[target('gathered','egg',20),target('gathered','twins',2)]},
 {id:'dairy',name:'Молочная ярмарка',icon:16,unlock:'Лунная корова',goals:[target('gathered','milk',12),target('gathered','nectar',2)]},
 {id:'harvest',name:'Золотые колосья',icon:92,unlock:'Знак коллекционера',goals:[target('gathered','wheat',24),target('gathered','amber',3)]},
 {id:'workshop',name:'Мастера Фелларии',icon:99,unlock:'Знак ремесленника',goals:[target('crafted','fineFlour',2),target('crafted','butter',2),target('crafted','bun',2)]},
 {id:'forest',name:'Лесные истории',icon:42,unlock:'Знак следопыта',goals:[target('sold','fox',3),target('sold','bear',2)]},
 {id:'curiosities',name:'Сокровища фермы',icon:102,unlock:'Знак редких пород',goals:[target('gathered','sapphireEgg',6),target('gathered','lunarMilk',6),target('sold','sapphireEgg',6),target('sold','lunarMilk',6)]}
] as const
export type CollectionId=typeof collections[number]['id']
const labels={gathered:'Собрано',crafted:'Изготовлено',sold:'Продано'}
const complete=(s:Stats,goals:readonly Criterion[])=>goals.every(g=>(s[g.metric][g.item]??0)>=g.target)
export function breedUnlocked(s:Stats,id:Breed){
 return complete(s,collections.find(c=>c.id===breeds[id].collection)!.goals)
}
export function collectionProgress(s:Stats){
 return collections.map(c=>({...c,done:complete(s,c.goals),rows:c.goals.map(g=>({
  ...g,label:labels[g.metric]+' · '+products[g.item][0],current:Math.min(g.target,s[g.metric][g.item]??0)
 }))}))
}
