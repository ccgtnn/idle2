import {pads,range,onRoad,type Battle,type Point} from '../../../modules/defense'

type Shot=Battle['shots'][number]
type Pose={frame:number,side:number,recovery:number}
export function windupMotion(skill:2|3|4|5){
 const mage=skill===5, artillery=skill===4, anticipation:number= mage?12:artillery?10:9
 const poses=new WeakMap<object,Pose>(),origins=new WeakMap<Shot,Point>()
 function update(b:Battle){
  b.units.forEach((u,i)=>{
   if(!u||u.hero.skill!==skill)return
   const p=pads[i],pose=poses.get(u)??{side:1,frame:0,recovery:0}
   poses.set(u,pose)
   const shot=b.shots.find(s=>s.k===skill&&s.ticks===s.total&&s.from.x===p.x&&s.from.y===p.y-81)
   if(shot){
    pose.side=shot.to.x<p.x?-1:1
    pose.frame=6;pose.recovery=6
    origins.set(shot,mage?{x:p.x+pose.side*65,y:p.y-146}:artillery?{x:p.x+pose.side*78,y:p.y-118}:{x:p.x+pose.side*73,y:p.y-94})
   }else if(pose.recovery){
    pose.frame=pose.recovery-->=4?6:7
   }else{
    pose.frame=0
    if(u.delay>anticipation)return
    // Predict entry on bends without changing the attack timer.
    let lead=anticipation+1
    for(const e of b.enemies){
     if(Math.hypot(e.x-p.x,e.y-p.y)>range(u)+110)continue
     const v=e.stop?0:Math.max(1,e.d-(last.get(e)??e.d-5))
     for(let n=u.delay;n<lead;n++){
      const q=onRoad(e.d+v*n)
      if(Math.hypot(q.x-p.x,q.y-p.y)<=range(u)){
       lead=n;pose.side=q.x<p.x?-1:1;break
      }
     }
    }
    if(lead<=anticipation){
     pose.frame=mage?(lead>=10?2:lead>=7?3:lead>=4?4:5):artillery?(lead>=8?2:lead>=6?3:lead>=3?4:5):(lead>=7?2:lead>=5?3:lead>=2?4:5)
    }
   }
  })
  for(const e of b.enemies)last.set(e,e.d)
 }
 const last=new WeakMap<object,number>()
 return {update,poses,origin:(s:Shot)=>origins.get(s)}
}
