import {type Garden,blooming,night,maxCoins} from './index'
import {specie,tier} from './catalog'
type Stats={species:number,unusual:number,rare:number,legendary:number,pairs:number,decor:number,bench:number,lantern:number,night:number}
type Requirement={key:keyof Stats,label:string,target:number}
type Exhibition={name:string,description:string,reward:number,requirements:Requirement[]}
export const exhibitions:Exhibition[]=[
 {name:'Первая выставка',description:'Пригласи гостей на цветочную поляну.',reward:35,requirements:[{key:'species',label:'Разные цветущие виды',target:4},{key:'decor',label:'Виды декора',target:2}]},
 {name:'Зеркальная аллея',description:'Размести одинаковые виды зеркально по обе стороны дорожки.',reward:60,requirements:[{key:'pairs',label:'Зеркальные пары разных видов',target:2},{key:'bench',label:'Скамейка на аллее',target:1}]},
 {name:'Ботаническая коллекция',description:'Покажи гостям результаты селекции.',reward:90,requirements:[{key:'species',label:'Разные цветущие виды',target:6},{key:'unusual',label:'Необычные и более редкие сорта',target:3}]},
 {name:'Ночной вернисаж',description:'Редкие цветы при свете садового фонаря.',reward:120,requirements:[{key:'rare',label:'Редкие и более ценные сорта',target:3},{key:'lantern',label:'Садовый фонарь',target:1},{key:'night',label:'Ночное время',target:1}]},
 {name:'Королевский сад',description:'Полная коллекция видов и роскошная аллея.',reward:220,requirements:[{key:'species',label:'Разные цветущие виды',target:8},{key:'legendary',label:'Легендарные сорта',target:2},{key:'decor',label:'Все виды декора',target:4}]},
]
export function exhibitionStats(s:Garden):Stats{
 const flowers=s.cells.filter(f=>blooming(f,s.clock)).map(f=>f!.cultivar)
 const distinct=[...new Set(flowers)]
 const pairs=new Set<number>()
 for(let row=0;row<4;row++)for(let col=0;col<2;col++){
  const a=s.cells[row*4+col],b=s.cells[row*4+3-col]
  if(blooming(a,s.clock)&&blooming(b,s.clock)&&specie(a.cultivar)===specie(b.cultivar))pairs.add(specie(a.cultivar))
 }
 const decor=new Set(s.decor.filter(d=>d!==null))
 return {species:new Set(flowers.map(specie)).size,unusual:distinct.filter(f=>tier(f)>=1).length,rare:distinct.filter(f=>tier(f)>=2).length,legendary:distinct.filter(f=>tier(f)===4).length,pairs:pairs.size,decor:decor.size,bench:decor.has(2)?1:0,lantern:decor.has(1)?1:0,night:night(s)?1:0}
}
export function qualifies(stats:Stats,id:number){
 const e=exhibitions[id]
 return !!e&&e.requirements.every(r=>stats[r.key]>=r.target)
}
export function claimExhibition(s:Garden,id:number){
 if(!Number.isInteger(id)||id<0||id>=exhibitions.length||s.awards[id]||!qualifies(exhibitionStats(s),id))return false
 s.awards[id]=true;s.coins=Math.min(maxCoins,s.coins+exhibitions[id].reward);return true
}
