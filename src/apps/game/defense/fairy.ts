import {pads,range,type Battle,type Point} from '../../../modules/defense'

export async function loadFairy(url:string){
 const src=new Image()
 src.src=url
 await src.decode()
 const cell=document.createElement('canvas'),sheet=document.createElement('canvas')
 cell.width=cell.height=512
 sheet.width=8*224;sheet.height=224
 const c=cell.getContext('2d',{willReadFrequently:true})!,out=sheet.getContext('2d')!
 out.imageSmoothingQuality='high'
 for(let i=0;i<8;i++){
  c.drawImage(src,(i%4)*512,Math.floor(i/4)*512,512,512,0,0,512,512)
  const data=c.getImageData(0,0,512,512),a=data.data
  // Only remove near-white neutral background. Keep pale blue and lilac wing panels.
  for(let j=0;j<a.length;j+=4){
   const white=Math.min(a[j],a[j+1],a[j+2])
   if(white>241)a[j+3]=(251-white)*26
  }
  c.putImageData(data,0,0)
  out.drawImage(cell,i*224,0,224,224)
 }
 return sheet.toDataURL('image/webp',.97)
}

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
