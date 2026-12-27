import {landing,reachable} from './paths'
import type {FarmEvent} from './events'
import {forecast} from './season'
import {pets,work} from './helpers'
import {type Item} from './catalog'
import {economy,used,stat,advance} from './economy'
import {animal,spawn,graze,starvation,type Point} from './herd'
import {traps,visit,predator} from './traps'
type Drop=Point & {id:number,item:Item,expires:number}
export function initial(campaign=false){
 return {...economy(),campaign,serial:2,tick:0,id:1,seed:17,animals:[animal(1,false,36,48),animal(2,false,70,68)],
 grass:[{id:-1,x:54,y:33},{id:-2,x:42,y:70}],drops:[{id:1,item:'egg',x:78,y:49,expires:220}] as Drop[],
 wheat:[] as (Point & {id:number,ready:number,grow:number})[],...traps(),...pets()}
}
export type Farm=ReturnType<typeof initial>
function roll(s:Farm){s.seed=s.seed*16807%2147483647;return s.seed/2147483647}
export function buy(s:Farm,cow:boolean){
 const price=cow?60:40
 if(s.money<price||s.animals.length>=7)return 'Не хватает монет или мест (максимум 7)'
 s.money-=price;s.animals.push(spawn(s.animals,++s.serial,cow));return ''
}
export function plant(s:Farm,x:number,y:number,wheat:boolean){
 const free=s.season.active==='rain'
 if(!s.water&&!free)return 'Набери воду в колодце'
 if(x<5||x>95||y<26||y>79)return 'Выбери место на поляне'
 if(!wheat&&!reachable(x,y))return 'Посади траву ближе к центру поляны'
 if(s.grass.length+s.wheat.length>=24)return 'Полянка заполнена'
 if(!free)s.water--
 const grow=s.season.active==='sun'?40:80
 if(wheat)s.wheat.push({id:++s.id,x,y,ready:s.tick+grow,grow})
 else s.grass.push({id:++s.id,x,y})
 return ''
}
export function collect(s:Farm,id:number,events?:FarmEvent[]){
 const i=s.drops.findIndex(o=>o.id===id)
 if(i<0)return ''
 if(used(s)>=stat(s,'store'))return 'Склад заполнен'
 const {item:k,x,y}=s.drops.splice(i,1)[0]
 events?.push({kind:'pickup',item:k,x,y})
 s.stock[k]=(s.stock[k]??0)+1
 return ''
}
function drop(s:Farm,p:Point,item:Item){
 s.drops.push({x:p.x,y:p.y,id:++s.id,item,expires:s.tick+220})
}
export function step(s:Farm,events?:FarmEvent[]){
 s.tick++
 forecast(s.season,s.tick)
 const sum=advance(s,events)
 if(s.drops.length&&s.drops[0].expires<=s.tick)s.drops=s.drops.filter(o=>o.expires>s.tick)
 for(const p of s.wheat)if(p.ready===s.tick)drop(s,p,'wheat')
 if(s.wheat.some(p=>p.ready<=s.tick))s.wheat=s.wheat.filter(p=>p.ready>s.tick)
 const event=visit(s)
 if(s.revenue>=180)s.campaign=false
 graze(s.animals,s.grass,s.tick,s.enemy?.blockedX?undefined:predator(s),()=>roll(s),a=>drop(s,landing(a,s.animals,s.drops),a.cow?'milk':'egg'))
 work(s,id=>collect(s,id,events))
 let lost=false
 if(s.campaign&&s.animals.some(a=>a.hunger>=starvation)){
  for(let i=s.animals.length-1;i>=0;i--)if(s.animals[i].hunger>=starvation)s.animals.splice(i,1)
  lost=true
 }
 return lost?'Животное погибло от голода':event?event:sum?'+'+sum+' монет':''
}
