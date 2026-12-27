import {type Item,goods} from './catalog'
import {economy,used,stat,advance} from './economy'
type Point={x:number,y:number}
type Animal=Point & {cow:boolean,dir:number,frame:number,wait:number,food?:Point,walk?:Point}
type Drop=Point & {id:number,item:Item,expires:number}
function animal(cow:boolean,x:number,y:number):Animal{return {x,y,cow,dir:1,frame:cow?16:4,wait:0}}
export function initial(){
 return {...economy(),tick:0,id:1,seed:17,animals:[animal(false,36,48),animal(false,70,68)],
 grass:[{x:54,y:33},{x:42,y:70}],drops:[{id:1,item:'egg',x:78,y:49,expires:220}] as Drop[],
 wheat:[] as (Point & {ready:number})[],enemy:null as null|{hp:number,end:number,icon:number}}
}
export type Farm=ReturnType<typeof initial>
function roll(s:Farm){s.seed=s.seed*16807%2147483647;return s.seed/2147483647}
export function buy(s:Farm,cow:boolean){
 const price=cow?60:40
 if(s.money<price||s.animals.length>=7)return 'Не хватает монет или мест (максимум 7)'
 s.money-=price;s.animals.push(animal(cow,45+roll(s)*20,40));return ''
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
function graze(s:Farm){
 const taken=new Set(s.animals.map(a=>a.food))
 const hungry=s.animals.filter(a=>!a.wait&&!a.food)
 for(const g of s.grass){
  if(taken.has(g)||!hungry.length)continue
  const distance=(a:Animal)=>Math.hypot(g.x-a.x,(g.y-a.y)*1.8)
  hungry.sort((a,b)=>distance(a)-distance(b))
  const nearest=hungry.shift()!
  nearest.food=g;nearest.walk=undefined
 }
 for(const a of s.animals){
  const base=a.cow?16:4
  a.frame=base
  if(a.wait){
   if(a.wait>(a.cow?80:40))a.frame=a.cow?18:7
   if(!--a.wait){drop(s,a,a.cow?'milk':'egg');a.x+=a.x>50?-9:9}
   continue
  }
  const dist=(p:Point)=>Math.hypot(p.x-a.x,(p.y-a.y)*1.8)
  if(!a.food&&(!a.walk||dist(a.walk)<2))a.walk={x:28+roll(s)*55,y:42+roll(s)*30}
  const target=a.food??a.walk!,l=dist(target)
  if(l<2){
   if(a.food){s.grass.splice(s.grass.indexOf(a.food),1);a.food=undefined;a.wait=a.cow?100:60}
   continue
  }
  const ratio=Math.min(1,(a.food?1.8:.6)/l)
  a.dir=target.x<a.x?-1:1
  a.frame=base+Number(!a.cow&&!!a.food)+Math.floor(s.tick/(a.food?2:4))%2
  a.x+=(target.x-a.x)*ratio;a.y+=(target.y-a.y)*ratio
 }
}
export function scare(s:Farm){if(s.enemy&&!--s.enemy.hp)s.enemy=null}
export function step(s:Farm){
 s.tick++
 const sum=advance(s)
 s.drops=s.drops.filter(o=>o.expires>s.tick)
 for(const p of s.wheat)if(p.ready===s.tick)drop(s,p,'wheat')
 s.wheat=s.wheat.filter(p=>p.ready>s.tick)
 graze(s)
 if(s.tick%340===300){
  const bear=Math.floor(s.tick/340)%2
  s.enemy={icon:11+bear,hp:bear?4:2,end:s.tick+90}
 }
 if(s.enemy?.end===s.tick){
  s.enemy=null
  const k=goods.find(k=>s.stock[k])
  if(k){s.stock[k]!--;return 'Хищник унёс товар'}
 }
 return sum?'+'+sum+' монет':''
}
