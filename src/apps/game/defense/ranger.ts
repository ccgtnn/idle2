import {pads,onRoad,range,type Battle,type Point} from '../../../modules/defense'

// [left, right, centre of coil, baseline]. The crossbow extends into the next cell.
const cuts=[
 [32,536,277,917],[545,1021,775,917],[1038,1532,1269,917],[1534,2026,1764,917],
 [36,537,275,1846],[538,1026,773,1846],[1026,1517,1264,1846],[1518,2030,1763,1846]
]
export async function loadRanger(url:string){
 const source=new Image()
 source.src=url
 await source.decode()
 const sheet=document.createElement('canvas')
 sheet.width=8*256;sheet.height=320
 const out=sheet.getContext('2d')!
 out.imageSmoothingQuality='high'
 const cell=document.createElement('canvas')
 cell.height=700
 for(const [i,[l,r,anchor,base]] of cuts.entries()){
  const w=cell.width=r-l
  const c=cell.getContext('2d',{willReadFrequently:true})!
  c.drawImage(source,l,base-690,w,700,0,0,w,700)
  const data=c.getImageData(0,0,w,700),a=data.data
  // Key the neutral white matte, including holes between the bow and string.
  for(let j=0;j<a.length;j+=4){
   const white=Math.min(a[j],a[j+1],a[j+2])
   if(white>214)a[j+3]=Math.min(255,(250-white)*7)
  }
  c.putImageData(data,0,0)
  out.drawImage(cell,i*256+128-(anchor-l)*.45,2,w*.45,315)
 }
 const img=new Image()
 img.src=sheet.toDataURL('image/webp',.96)
 await img.decode()
 return img.src
}
type Shot=Battle['shots'][number]
type Pose={frame:number,side:number,after:number}
export function rangerMotion(){
 const poses=new Map<object,Pose>()
 const origins=new WeakMap<Shot,Point>()
 function update(b:Battle){
  for(const [u] of poses)if(!b.units.some(a=>a===u))poses.delete(u)
  b.units.forEach((u,i)=>{
   if(!u||u.hero.skill!==0)return
   const p=pads[i],pose=poses.get(u)??{frame:0,side:1,after:0}
   poses.set(u,pose)
   const shot=b.shots.find(s=>s.k===0&&s.ticks===s.total&&s.from.x===p.x&&s.from.y===p.y-81)
   if(shot){
    pose.side=shot.to.x<p.x?-1:1
    pose.frame=4;pose.after=6
    origins.set(shot,{x:p.x+pose.side*74,y:p.y-123})
   }else if(pose.after){
    pose.frame=[0,7,7,6,6,6,5][pose.after--]
   }else{
    pose.frame=0
    if(u.delay>5)return
    // Anticipate the next target without delaying or changing the simulation.
    const near=b.enemies.filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<=range(u)+48)
     .sort((a,c)=>c.d-a.d)[0]
    if(!near)return
    const distance=Math.hypot(near.x-p.x,near.y-p.y)-range(u)
    const future=onRoad(near.d+25)
    if(distance>0&&Math.hypot(future.x-p.x,future.y-p.y)>range(u)+distance)return
    const lead=Math.max(u.delay,Math.ceil(distance/6))
    if(lead<=5){
     pose.side=near.x<p.x?-1:1
     pose.frame=lead>=4?1:lead>=2?2:3
    }
   }
  })
 }
 return {update,poses,origin:(s:Shot)=>origins.get(s)??s.from}
}
