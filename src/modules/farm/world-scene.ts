import type {Farm} from './farm-state'
import {starvation} from './herd'
import {breeds} from './breed-catalog'
import {interval,mealCapacity} from './animal-care'
import {kinds} from './helpers'
import {products} from './catalog'
import {predator} from './traps'
import {sec} from './layout'
import {actorMotion} from './actor-motion'
import {sprite,breedSprite,beastSprite,ellipse,groundShadow,type Atlases} from './canvas-sprites'
import {fieldLabel,heart} from './canvas-labels'
import {buildingScene} from './building-scene'

export function worldScene(atlas:Atlases){
 const buildings=buildingScene(atlas),motion=actorMotion(),birth=new Map<number,number>()
 const live=new Set<number>(),ordered:Farm['animals']=[]
 // Only the small vertical bob of pickups can reuse a frame. Never defer a predator,
 // a new or collected object, a resize, pause or a change of motion preference.
 let paintedAt=-Infinity,frontWidth=0,frontHeight=0,still=false
 let oldCage:Farm['cage']=null
 const shown:Farm['drops']=[]
 let first=true,foreground=false,beastKey='',hp=0,hitAt=-1000,arrival=0
 function ground(ctx:CanvasRenderingContext2D,w:number,h:number,ms:number,s:Farm,reduced:boolean){
  live.clear()
  for(let i=0;i<s.grass.length;i++){
   const g=s.grass[i];live.add(g.id)
   if(!birth.has(g.id))birth.set(g.id,first?ms-550:ms)
   const age=Math.min(1,(ms-birth.get(g.id)!)/550)
   const scale=reduced?1:Math.max(.12,age<.75?.12+age*1.28:1.08-(age-.75)*.32)
   const size=w*.18,angle=!reduced&&i<6?Math.sin(ms/(s.season.active==='wind'?320:640)+i)*.07:0
   sprite(ctx,atlas,72,g.x*w/100,g.y*h/100+(1-scale)*size*.27,size*scale,1,angle)
  }
  for(const id of birth.keys())if(!live.has(id))birth.delete(id)
  first=false
  for(const p of s.wheat){
   const progress=Math.min(1,Math.max(0,1-(p.ready-s.tick)/p.grow)),size=w*.13
   const scale=.26+.74*progress,x=p.x*w/100,y=p.y*h/100
   sprite(ctx,atlas,22,x,y+(1-scale)*size*.33,size*scale)
   fieldLabel(ctx,atlas,x,y+size*.48,w,sec(p.ready-s.tick))
  }
  for(const kind of kinds){
   const p=s.pets[kind];if(!p)continue
   const at=motion.position('pet:'+kind,p.x,p.y,s.tick,ms,reduced),x=at.x*w/100,y=at.y*h/100,size=w*(kind==='cat'?.16:.18)
   groundShadow(ctx,x,y,size);sprite(ctx,atlas,p.frame,x,y,size,p.dir)
   if(p.badge!=null)fieldLabel(ctx,atlas,x,y-size*.47,w,'+',{icon:p.badge})
  }
  // The previous flock used y-position as z-index; keep feet nearer the viewer on top.
  ordered.length=0
  for(const a of s.animals)ordered.push(a)
  ordered.sort((a,b)=>a.y-b.y)
  for(const a of ordered){
   const at=motion.position('animal:'+a.id,a.x,a.y,s.tick,ms,reduced),x=at.x*w/100,y=at.y*h/100
   const size=w*((a.cow?24:17.6)-Math.max(0,s.animals.length-3)*1.2)/100
   groundShadow(ctx,x,y,size)
   if(a.breed)breedSprite(ctx,atlas,a.frame,a.breed,x,y,size,a.dir)
   else sprite(ctx,atlas,a.frame,x,y,size,a.dir)
   const badgeY=y-size*.49
   if(a.mood==='flee')fieldLabel(ctx,atlas,x,badgeY,w,'!',{alarm:true})
   else if(a.mood==='eat')heart(ctx,x,badgeY-(!reduced?Math.sin(ms/220)*w*.009:0),w)
   else if(a.satiety&&(a.satiety-1)%interval(a)<20)
    fieldLabel(ctx,atlas,x,badgeY,w,sec((a.satiety-1)%interval(a)+1),{icon:a.satiety<=interval(a)&&a.breed?breeds[a.breed].icon:a.cow?19:9,bar:a.satiety/(mealCapacity(a))})
   else if(!a.satiety&&((!a.food&&a.hunger>30)||(s.campaign&&a.hunger>=starvation-150))){
    const danger=s.campaign&&a.hunger>=starvation-150
    fieldLabel(ctx,atlas,x,badgeY,w,danger?sec(starvation-a.hunger):'',{icon:8,alarm:danger})
   }
  }
 }
 function front(ctx:CanvasRenderingContext2D,w:number,h:number,ms:number,s:Farm,reduced:boolean){
  const active=!!(s.drops.length||s.enemy||s.cage)
  if(!active&&!foreground)return
  if(active&&!s.enemy&&!beastKey&&w===frontWidth&&h===frontHeight&&reduced===still&&
     oldCage===s.cage&&shown.length===s.drops.length&&(reduced||!shown.length||ms-paintedAt<63)&&
     shown.every((d,i)=>d===s.drops[i]))return
  paintedAt=ms;frontWidth=w;frontHeight=h;still=reduced;oldCage=s.cage
  shown.length=0
  foreground=active
  ctx.clearRect(0,0,w,h)
  for(const d of s.drops){
   shown.push(d)
   const size=Math.max(44,w*.17),x=d.x*w/100,y=d.y*h/100-(reduced?0:(1+Math.sin(ms*Math.PI/1000+d.id*.37))*size*.025)
   // Soft, flat glow instead of a per-sprite blur/filter.
   ellipse(ctx,x,y+size*.08,size*.34,size*.29,d.item==='twins'||d.item==='nectar'||d.item==='amber'||d.item==='sapphireEgg'||d.item==='lunarMilk'?'#ffe79d50':'#fff6b82b')
   sprite(ctx,atlas,d.item==='egg'?70:products[d.item][2],x,y,size)
  }
  if(s.cage)sprite(ctx,atlas,products[s.cage.kind][2],s.cage.x*w/100,s.cage.y*h/100,w*.21)
  if(s.enemy){
   const e=s.enemy,p=predator(s)!
   const key=e.kind+':'+e.end
   if(beastKey!==key){beastKey=key;hp=e.hp;arrival=ms;hitAt=-1000}
   if(hp!==e.hp){hp=e.hp;hitAt=ms}
   const at=motion.position('beast:'+key,p.x,p.y,s.tick,ms,reduced)
   const size=w*(e.kind==='bear'?.26:.22),pace=e.kind==='bear'?1200:720
   const held=e.blockedX!=null,frame=held||reduced?0:Math.floor((ms-arrival)*8/pace)%8
   const flinch=reduced?0:Math.max(0,1-(ms-hitAt)/280)
   beastSprite(ctx,atlas,e.kind,frame,at.x*w/100+flinch*size*.05,at.y*h/100-flinch*size*.045,size,-flinch*.13+(held&&!reduced?Math.sin(ms/95)*.05:0))
  }else beastKey=''
 }
 return {
  draw(ctx:CanvasRenderingContext2D,overlay:CanvasRenderingContext2D,w:number,h:number,ms:number,s:Farm,reduced:boolean){
   motion.begin();ground(ctx,w,h,ms,s,reduced);buildings.draw(ctx,w,h,ms,s,reduced);front(overlay,w,h,ms,s,reduced);motion.end()
  },
  resetMotion(){motion.reset();buildings.reset()}
 }
}
