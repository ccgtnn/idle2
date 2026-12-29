import {stat,roll,type Build} from './tree'
import {trailArmor,flowerHp,type Companion} from './companions'
import type {Wave} from './index'
export type Depths={
 second?:number,extra?:number[],from:number,bonus:number[],rim:number,marks:number[],buds:number[],reverse:number,primed:boolean
}
export const guide:Record<Companion,string>={
 solo:'Золотая оправа · взорви или опусти до дна',
 tiger:`Следы по порядку · +${trailArmor} брони за след, 12 урона за третий`,
 cel:'Зажги три звезды в любом порядке для 6 щита',
 iskra:'Бочки · зажги соседним рядом для взрыва',
 flora:'Ростки · два сбора рядом лечат и снимают яд',
 astra:'Руны · меняют падение, каскад бьёт сильнее'
}
export function depths(round:number,seed:number,n:number,hero:Companion,previous?:Depths):Depths{
 const flip=(seed+round)%2
 const pos=(x:number,y:number)=>y*n+(flip?n-1-x:x)
 const c=Math.floor(n/2)
 const diagonal=[pos(1,1),pos(2,2),pos(3,3)]
 const points=[pos(1,1),pos(n-2,c),pos(c,n-2)]
 const marks=hero==='solo'?[]:hero==='tiger'?diagonal:hero==='astra'?[pos(0,1),pos(n-1,n-2)]:points
 return {from:previous?.from??round,bonus:previous?.bonus??[],rim:(seed+round*3)%n,marks,buds:[],reverse:0,primed:false}
}
export function nearby(i:number,j:number,n:number){
 return Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n))<=1
}
export function validDepths(d:Depths,r:number,n:number){
 const list=(v:number[],min:number,max:number)=>Array.isArray(v)&&v.length<=max-min+1&&
  v.every(i=>Number.isInteger(i)&&i>=min&&i<=max)&&new Set(v).size===v.length
 return !!d&&(d.second===undefined&&d.extra===undefined||d.second!==undefined&&Number.isInteger(d.second)&&d.second>=-1&&d.second<n*n&&!!d.extra&&list(d.extra,d.from,r)&&d.extra.includes(r)===(d.second===-1))&&Number.isInteger(d.from)&&d.from>=0&&d.from<=r&&list(d.bonus,d.from,r)&&
  Number.isInteger(d.rim)&&d.rim>=-1&&d.rim<n*n&&d.bonus.includes(r)===(d.rim===-1)&&
  list(d.marks,0,n*n-1)&&d.marks.length<=3&&list(d.buds,0,n*n-1)&&d.buds.every(i=>d.marks.includes(i))&&
  [0,1,2].includes(d.reverse)&&typeof d.primed==='boolean'
}
export function fieldWave(d:Depths,w:Wave,hero:Companion,round:number){
 const n=Math.sqrt(w.before.length)
 let {rim,marks,buds,reverse,bonus}=d
 if(rim>=0){
  const landed=w.origins.indexOf(rim)
  if(rim>=n*(n-1)||w.blasts?.includes(rim)||landed>=n*(n-1)){
   rim=-1;bonus=[...bonus,round]
  }else if(landed>=0)rim=landed
 }
 let {second,extra}=d
 if(second!==undefined&&second>=0){
  const dest=w.origins.indexOf(second)
  if(second>=n*(n-1)||w.blasts?.includes(second)||dest>=n*(n-1)){
   second=-1;extra=[...extra??[],round]
  }else if(dest>=0)second=dest
 }
 let attack=0,heal=0,shield=0
 const touched=(i:number)=>w.removed.includes(i)
 if(marks.length){
  if(hero==='tiger'&&touched(marks[0])){
   shield=trailArmor
   marks=marks.slice(1)
   if(!marks.length)attack=12
  }
  if(hero==='cel'){
   marks=marks.filter(i=>!touched(i))
   if(!marks.length)shield=6
  }
  if(hero==='flora'){
   const near=marks.filter(i=>w.removed.some(j=>nearby(i,j,n)))
   const ripe=near.filter(i=>buds.includes(i))
   heal=ripe.length*flowerHp
   marks=marks.filter(i=>!ripe.includes(i))
   buds=marks.filter(i=>near.includes(i)||buds.includes(i))
  }
  if(hero==='iskra'){
   marks=marks.filter(i=>!w.barrels?.includes(i))
   attack=Math.max(0,(w.barrels?.length??0)-1)*5
  }
  if(hero==='astra'&&marks.some(touched)&&!reverse)reverse=1
 }
 return {depths:{...d,rim,bonus,second,extra,marks,buds,reverse,primed:false},attack,heal,shield}
}
export type Daily={date:string,paid:number[]}
export function floorGems(d:Depths,r:number,b?:Build,seed=0){
 const rims=Number(d.bonus.includes(r))+Number(d.extra?.includes(r)??false)
 return 1+rims+Number(roll(seed,r,0,31,stat(b,'gem')))+Number(!!rims&&roll(seed,r,0,32,stat(b,'rim')))
}
export function settleDiamonds(d:Depths,through:number,date:string,last?:Daily,b?:Build,seed=0){
 const daily=last&&last.date>=date?{date:last.date,paid:[...last.paid]}:{date,paid:[] as number[]}
 let earned=0
 for(let r=d.from;r<=through;r++)if(!daily.paid.includes(r)){
  daily.paid.push(r)
  earned+=floorGems(d,r,b,seed)
 }
 return {daily,earned}
}
