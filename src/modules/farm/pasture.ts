import {type Item,goods} from './catalog'
import {economy,used,stat,advance} from './economy'
import {animal,spawn,graze,starvation,type Point} from './herd'
type Drop=Point & {id:number,item:Item,expires:number}
export function initial(campaign=false){
 return {...economy(),campaign,serial:2,tick:0,id:1,seed:17,animals:[animal(1,false,36,48),animal(2,false,70,68)],
 grass:[{x:54,y:33},{x:42,y:70}],drops:[{id:1,item:'egg',x:78,y:49,expires:220}] as Drop[],
 wheat:[] as (Point & {ready:number})[],enemy:null as null|{hp:number,end:number,icon:number}}
}
export type Farm=ReturnType<typeof initial>
function roll(s:Farm){s.seed=s.seed*16807%2147483647;return s.seed/2147483647}
export function buy(s:Farm,cow:boolean){
 const price=cow?60:40
 if(s.money<price||s.animals.length>=7)return 'Не хватает монет или мест (максимум 7)'
 s.money-=price;s.animals.push(spawn(s.animals,++s.serial,cow));return ''
}
export function plant(s:Farm,x:number,y:number,wheat:boolean){
 if(!s.water)return 'Набери воду в колодце'
 if(x<5||x>95||y<26||y>79)return 'Выбери место на поляне'
 if(s.grass.length+s.wheat.length>=24)return 'Полянка заполнена'
 s.water--
 if(wheat)s.wheat.push({x,y,ready:s.tick+80})
 else s.grass.push({x,y})
 return ''
}
export function collect(s:Farm,id:number){
 const i=s.drops.findIndex(o=>o.id===id)
 if(i<0)return ''
 if(used(s)>=stat(s,'store'))return 'Склад заполнен'
 const k=s.drops.splice(i,1)[0].item
 s.stock[k]=(s.stock[k]??0)+1
 return ''
}
function drop(s:Farm,p:Point,item:Item){
 s.drops.push({x:p.x,y:p.y,id:++s.id,item,expires:s.tick+220})
}
export const predator=(s:Farm)=>s.enemy?{x:56+(s.enemy.end-s.tick)/3,y:55}:undefined
export function scare(s:Farm){if(s.enemy&&!--s.enemy.hp)s.enemy=null}
export function step(s:Farm){
 s.tick++
 const sum=advance(s)
 s.drops=s.drops.filter(o=>o.expires>s.tick)
 for(const p of s.wheat)if(p.ready===s.tick)drop(s,p,'wheat')
 s.wheat=s.wheat.filter(p=>p.ready>s.tick)
 if(s.tick%340===300){
  const bear=Math.floor(s.tick/340)%2
  s.enemy={icon:11+bear,hp:bear?4:2,end:s.tick+90}
 }
 if(s.revenue>=180)s.campaign=false
 graze(s.animals,s.grass,s.tick,predator(s),()=>roll(s),a=>drop(s,a,a.cow?'milk':'egg'))
 let lost=false
 if(s.campaign&&s.animals.some(a=>a.hunger>=starvation)){
  s.animals=s.animals.filter(a=>a.hunger<starvation);lost=true
 }
 if(s.enemy?.end===s.tick){
  s.enemy=null
  const k=goods.find(k=>s.stock[k])
  if(k){s.stock[k]!--;return 'Хищник унёс товар'}
 }
 return lost?'Животное погибло от голода':sum?'+'+sum+' монет':''
}
