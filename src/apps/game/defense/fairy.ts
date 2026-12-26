import {pads,range,type Battle,type Point} from '../../../modules/defense'


type Shot=Battle['shots'][number]
type Pose={side:number,frame:number,release:number}
export function fairyMotion(){
 const poses=new WeakMap<object,Pose>(),origins=new WeakMap<Shot,Point>()
 function update(b:Battle){
  b.units.forEach((u,i)=>{
   if(!u||u.hero.skill!==1)return
   const p=pads[i],pose=poses.get(u)??{side:1,frame:0,release:0}
   poses.set(u,pose)
   const shot=b.shots.find(s=>s.k===1&&s.ticks===s.total&&s.from.x===p.x&&s.from.y===p.y-81)
   if(shot){
    pose.side=shot.to.x<p.x?-1:1
    pose.frame=6;pose.release=2
    origins.set(shot,{x:p.x+pose.side*68,y:p.y-116})
   }else if(pose.release){
    pose.frame=pose.release--===2?6:7
   }else{
    pose.frame=0
    if(u.delay>3)return
    const near=b.enemies.find(e=>Math.hypot(e.x-p.x,e.y-p.y)<=range(u)+18)
    if(near){
     pose.side=near.x<p.x?-1:1
     pose.frame=u.delay<=1?5:4
    }
   }
  })
 }
 return {update,poses,origin:(shot:Shot)=>origins.get(shot)}
}
