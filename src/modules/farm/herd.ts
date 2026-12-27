export type Point={x:number,y:number}
type Mood='walk'|'look'|'eat'|'rest'|'flee'
export type Animal=Point & {
 id:number,cow:boolean,dir:number,frame:number,mood:Mood,
 satiety:number,hunger:number,rest:number,goal?:Point,food?:Point
}
export const starvation=450
export const cycle=(cow:boolean)=>cow?100:60
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.8)
const radius=(a:Animal)=>a.cow?9:6.5
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v))
export function animal(id:number,cow:boolean,x:number,y:number):Animal{
 return {id,cow,x,y,dir:1,frame:cow?16:4,mood:'look',satiety:0,hunger:0,rest:0}
}
export function spawn(herd:Animal[],id:number,cow:boolean){
 const a=animal(id,cow,50,44)
 for(const y of [44,56,69,32])for(const x of [50,30,70,88,12]){
  if(herd.every(b=>distance(b,{x,y})>=radius(a)+radius(b)))return {...a,x,y}
 }
 return a
}
function constrain(a:Animal){
 const r=radius(a)
 a.x=clamp(a.x,r,100-r)
 a.y=clamp(a.y,27,76)
}
function separate(herd:Animal[]){
 // Resolve body contact in pasture units, with extra passes at field edges.
 for(let pass=0;pass<10;pass++){
  let moved=false
  for(let i=0;i<herd.length;i++)for(let j=0;j<i;j++){
   const a=herd[i],b=herd[j],d=distance(a,b),gap=radius(a)+radius(b)-d
   if(gap<=.001)continue
   const push=(gap+.02)/2,dx=d?(a.x-b.x)*push/d:push,dy=d?(a.y-b.y)*push/d:0
   a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy
   constrain(a);constrain(b);moved=true
  }
  if(!moved)break
 }
}
function move(a:Animal,to:Point,speed:number){
 const ratio=Math.min(1,speed/Math.max(.01,distance(a,to)))
 if(Math.abs(to.x-a.x)>.2)a.dir=to.x>a.x?1:-1
 a.x+=(to.x-a.x)*ratio;a.y+=(to.y-a.y)*ratio
 constrain(a)
}
function animate(a:Animal,t:number){
 const base=a.cow?33:25
 const phase=t+a.id*3
 switch(a.mood){
  case 'walk':a.frame=base+Math.floor(phase/(a.food?2:3))%4;break
  case 'eat':a.frame=phase%7<4?(a.cow?18:7):base+6;break
  case 'look':a.frame=base+4;break
  case 'rest':a.frame=phase%14<8?base+5:base+4;break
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
 const available=herd.filter(a=>!a.satiety&&a.mood!=='flee')
 for(const g of grass){
  if(!available.length)break
  available.sort((a,b)=>distance(a,g)-distance(b,g))
  const a=available.shift()!
  a.food=g;a.goal=undefined;a.rest=0
 }
 for(const a of herd){
  if(a.satiety){
   a.satiety--
   if(a.satiety%cycle(a.cow)===0)produce(a)
  }else a.hunger++
  if(a.mood==='flee'&&threat){
   const dx=a.x-threat.x,dy=a.y-threat.y
   const wall=(a.x<=11&&dx<0)||(a.x>=89&&dx>0)
   move(a,{x:a.x+dx,y:a.y+(wall||(!dx&&!dy)?(a.y<55?-20:20):dy)},a.cow?1.8:2.4)
   a.goal=undefined;a.rest=0
  }else if(a.food){
   if(distance(a,a.food)<radius(a)+1){
    a.dir=a.food.x>=a.x?1:-1
    grass.splice(grass.indexOf(a.food),1);a.food=undefined
    a.satiety=2*cycle(a.cow);a.hunger=0;a.mood='eat'
   }else move(a,a.food,a.cow?1.45:1.8)
  }else if(a.satiety>2*cycle(a.cow)-17)a.mood='eat'
  else if(a.rest>0){
   a.rest--;a.mood=a.satiety?'rest':'look'
   if(a.rest===4)a.dir*=-1
  }else{
   a.goal??={x:27+roll()*53,y:42+roll()*30}
   move(a,a.goal,a.cow?.48:.75)
   if(distance(a,a.goal)<2||tick%80===a.id%80){
    a.goal=undefined;a.rest=8+Math.floor(roll()*9)
   }
  }
  animate(a,tick)
 }
 separate(herd)
}
