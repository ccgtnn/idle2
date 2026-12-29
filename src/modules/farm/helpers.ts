import {type Item,products} from './catalog'
import type {Economy} from './economy-state'
import {used,stat} from './inventory'
import {type Point,distance} from './herd'
import {type traps,predator} from './traps'

export const helpers={
 cat:{name:'Кошка',price:35,task:'Собирает урожай',frame:45,x:27,y:72},
 dog:{name:'Собака',price:50,task:'Охраняет склад',frame:53,x:70,y:72}
}
export type Kind=keyof typeof helpers
export const kinds=Object.keys(helpers) as Kind[]
type Pet=Point & {dir:number,frame:number,rest:number,badge:number|null}
export const pets=()=>({pets:{} as Partial<Record<Kind,Pet>>})
type Home=ReturnType<typeof pets>&Economy
type Yard=Home&ReturnType<typeof traps>&{tick:number,drops:(Point & {item:Item,id:number,expires:number})[]}

export function adopt(s:Home,kind:Kind){
 const info=helpers[kind]
 if(s.pets[kind])return 'Уже на ферме'
 if(s.money<info.price)return 'Недостаточно монет'
 s.money-=info.price
 s.pets[kind]={x:info.x,y:info.y,dir:1,frame:info.frame+4,rest:0,badge:null}
 return ''
}
function run(p:Pet,kind:Kind,to:Point,tick:number,reach:number){
 const d=distance(p,to),info=helpers[kind]
 if(d<=reach){
  p.frame=info.frame+(tick%45<32?4:5)
  return true
 }
 const speed=Math.min(1,(kind==='cat'?2.1:2.6)/d)
 if(Math.abs(to.x-p.x)>.1)p.dir=to.x>p.x?1:-1
 p.x+=(to.x-p.x)*speed;p.y+=(to.y-p.y)*speed
 p.frame=info.frame+Math.floor(tick/2)%4
 return false
}
function gather(s:Yard,cat:Pet,collect:(id:number)=>void){
 if(cat.rest){
  cat.frame=helpers.cat.frame+(cat.rest>7?6:7)
  if(!--cat.rest)cat.badge=null
  return
 }
 // Drops are appended in expiry order. Never remove a product without storage.
 const target=s.drops[0]
 if(!target||used(s)>=stat(s,'store')){
  run(cat,'cat',helpers.cat,s.tick,2)
  return
 }
 if(run(cat,'cat',target,s.tick,6)){
  collect(target.id)
  cat.badge=products[target.item][2]
  cat.rest=12
 }
}
export function work(s:Yard,collect:(id:number)=>void){
 const {cat,dog}=s.pets
 if(cat)gather(s,cat,collect)
 if(!dog)return
 const target=predator(s)
 if(!target){run(dog,'dog',helpers.dog,s.tick,2);return}
 const post={x:target.x-14,y:target.y+6}
 if(run(dog,'dog',post,s.tick,2)&&s.enemy){
  s.enemy.blockedX=target.x
  dog.dir=1
  dog.frame=helpers.dog.frame+(s.tick%8<6?6:7)
 }
}
