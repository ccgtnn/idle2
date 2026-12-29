import {keepOnPath} from './paths'
import {interval,mealCapacity} from './animal-care'
import {assignFood,type Animal,type Point} from './forage'
export type {Animal,Point} from './forage'
export const starvation=450
export {cycle} from './animal-care'
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.8)
const radius=(a:Animal)=>a.cow?9:6.5

export function animal(id:number,cow:boolean,x:number,y:number):Animal{
 return {id,cow,x,y,dir:1,frame:cow?16:4,mood:'look',satiety:0,hunger:0,rest:0}
}
export function spawn(herd:Animal[],id:number,cow:boolean){
 const a=animal(id,cow,50,44)
 for(const y of [44,56,69,32])for(const x of [50,33,69,58,41]){
  if(herd.every(b=>distance(b,{x,y})>=radius(a)+radius(b)))return {...a,x,y}
 }
 return a
}

function separate(herd:Animal[]){
 // Extra clearance for large sprites in small herds. Reach for food stays unchanged.
 const clearance=Math.max(0,7-herd.length)*1.5
 // Resolve body contact in pasture units, with extra passes at field edges.
 for(let pass=0;pass<10;pass++){
  let moved=false
  for(let i=0;i<herd.length;i++)for(let j=0;j<i;j++){
   const a=herd[i],b=herd[j],d=distance(a,b),gap=radius(a)+radius(b)+clearance-d
   if(gap<=.001)continue
   const push=(gap+.02)/2,dx=d?(a.x-b.x)*push/d:push,dy=d?(a.y-b.y)*push/d:0
   a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy
   keepOnPath(a);keepOnPath(b);moved=true
  }
  if(!moved)break
 }
}
function move(a:Animal,to:Point,speed:number){
 const ratio=Math.min(1,speed/Math.max(.01,distance(a,to)))
 if(Math.abs(to.x-a.x)>.2)a.dir=to.x>a.x?1:-1
 a.x+=(to.x-a.x)*ratio;a.y+=(to.y-a.y)*ratio
 keepOnPath(a)
}
function animate(a:Animal,t:number){
 const base=a.cow?33:25
 const phase=t+a.id*3
 switch(a.mood){
  case 'walk':a.frame=base+Math.floor(phase/(a.food?2:3))%4;break
  case 'eat':{
   const elapsed=mealCapacity(a)-a.satiety
   a.frame=a.cow?81+Math.floor(elapsed/4)%4:elapsed<8?31:77+Math.floor((elapsed-8)/2)%4
   break
  }
  case 'look':
  case 'rest':
   a.frame=a.cow?85+Math.floor(a.rest/3)%4:(a.satiety?75:73)+Math.floor(a.rest/3)%2
   break
  case 'flee':a.frame=phase%4<2?base+7:base+phase%4
 }
}
export function graze(herd:Animal[],grass:Point[],tick:number,threat:Point|undefined,
 roll:()=>number,produce:(at:Animal)=>void){
 // Renew reservations by distance so a blocked animal cannot monopolise food.
 for(const a of herd){
  a.food=undefined
  a.mood=threat&&distance(a,threat)<29?'flee':'walk'
 }
 assignFood(herd,grass,starvation-150)
 for(const a of herd){
  const blocking=!a.food&&herd.find(b=>b.food&&distance(a,b.food)<22)
  if(a.satiety){
   a.satiety--
   if(a.satiety%interval(a)===0)produce(a)
  }else a.hunger++
  if(a.mood==='flee'&&threat){
   const dx=a.x-threat.x,dy=a.y-threat.y
   const wall=(a.x<=11&&dx<0)||(a.x>=89&&dx>0)
   move(a,{x:a.x+dx,y:a.y+(wall||(!dx&&!dy)?(a.y<55?-20:20):dy)},a.cow?1.8:2.4)
   a.goal=undefined;a.rest=0
  }else if(blocking){
   // Clear a reserved feeding spot even when the hedge prevents a sideways step.
   const side=blocking.food!.y>52?-1:1
   move(a,{x:a.x+(a.x>50?-7:7),y:a.y+side*14},1.6)
   a.goal=undefined;a.rest=0
  }else if(a.food){
   if(distance(a,a.food)<radius(a)+1){
    a.dir=a.food.x>=a.x?1:-1
    grass.splice(grass.indexOf(a.food),1);a.food=undefined
    a.satiety=mealCapacity(a);a.hunger=0;a.mood='eat'
   }else move(a,a.food,a.cow?1.45:1.8)
  }else if(a.satiety>mealCapacity(a)-17)a.mood='eat'
  else if(a.rest>0){
   a.rest--;a.mood=a.satiety?'rest':'look'
   if(!a.rest)a.dir*=-1
  }else{
   if(!a.goal){a.goal={x:27+roll()*53,y:42+roll()*30};keepOnPath(a.goal)}
   move(a,a.goal,a.cow?.48:.75)
   if(distance(a,a.goal)<2||tick%80===a.id%80){
    a.goal=undefined;a.rest=8+Math.floor(roll()*9)
   }
  }
  animate(a,tick)
 }
 separate(herd)
}
