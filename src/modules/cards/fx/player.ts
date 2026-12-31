import {bake,burst,ease,glow,type Point,type Scene} from './light'
import {paintSpell,freeze} from './spells'
import {depart,impact,label,mana,strike,strikePose,summon,healLight} from './impact'
import {heroFracture,heroVictory} from './finale'
import {secretArmed,secretReveal} from './secret'
import type {Cue,Plan} from './plan'

export interface Anchors {
 w:number;h:number
 points:Map<string,Point>
 images:Map<string,HTMLImageElement>
 attacker?:HTMLElement
}
type Run={plan:Plan;anchors:Anchors;start:number;done:boolean;released:boolean;commit:()=>void;resolve:()=>void;timers:ReturnType<typeof setTimeout>[];motion?:Animation}

export const pixelBudget=900_000
export function rasterSize(w:number,h:number,dpr:number){
 const scale=Math.min(1.5,Math.max(1,dpr),Math.sqrt(pixelBudget/Math.max(1,w*h)))
 return {width:Math.max(1,Math.floor(w*scale)),height:Math.max(1,Math.floor(h*scale))}
}
function clock(canvas:HTMLCanvasElement){
 const t=canvas.ownerDocument.timeline?.currentTime
 return typeof t==='number'?t:0
}
function reveal(s:Scene,p:Point,t:number,img:HTMLImageElement){
 if(!img.complete||!img.naturalWidth)return
 const {g}=s,r=p.r*(.8+.2*ease(t))
 g.save();g.globalAlpha*=ease(t*2.4);g.beginPath();g.arc(p.x,p.y,r,0,Math.PI*2);g.clip()
 const size=Math.min(img.naturalWidth,img.naturalHeight)
 g.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)*.24,size,size,p.x-r,p.y-r,r*2,r*2)
 g.restore()
}
function paintCue(s:Scene,c:Cue,run:Run,age:number){
 const t=(age-c.start)/c.duration,p=run.anchors.points.get(c.at)
 if(!p||t<0||t>=1)return
 const to=c.to?run.anchors.points.get(c.to):undefined
 switch(c.kind){
  case 'heroFracture':{
   const route=run.plan.route
   const contact=route?.kind==='strike'&&route.from===c.at?run.anchors.points.get(route.to):undefined
   // A weapon wielder killed by retaliation shatters at the impact point,
   // not at its resting HUD position.
   const pose=contact&&route?strikePose(p,contact,route.contact,route.contact):undefined
   heroFracture(s,pose?{x:p.x+pose.x,y:p.y+pose.y,r:p.r*pose.scale}:p,t,run.anchors.images.get('hero:'+c.at));break
  }
  case 'heroVictory':heroVictory(s,p,t);break
  case 'secretArmed':secretArmed(s,p,t);break
  case 'secretReveal':secretReveal(s,p,t,c.name??'Секрет',run.anchors.images.get('secret:'+c.card),c.at==='hero-1'?1:-1);break
  case 'summon':{
   const img=run.anchors.images.get('summon:'+c.at)
   if(age<run.plan.commit&&img)reveal(s,p,t,img)
   summon(s,p,t,c);break
  }
  case 'impact':impact(s,p,t,c);label(s,p,t,c);break
  case 'heal':healLight(s,p,t,c);break
  case 'wardBreak':glow(s,'gold',p.x,p.y,p.r*1.75,Math.sin(Math.PI*t));burst(s,p,t,'gold','shard',18);break
  case 'weaponBreak':burst(s,p,t,'steel','shard',18);break
  case 'poison':glow(s,'grove',p.x,p.y,p.r*1.65,Math.sin(Math.PI*t));burst(s,p,t,'grove','dust',13);break
  case 'freeze':freeze(s,p,t);break
  case 'thaw':burst(s,p,t,'ice','thaw',23);break
  case 'death':
  case 'bounce':depart(s,p,t,c,run.anchors.images.get('depart:'+c.at),to);break
  case 'buff':glow(s,c.tint,p.x,p.y,p.r*1.8,Math.sin(Math.PI*t));burst(s,p,t,c.tint,'dust',15);label(s,p,t,c);break
  case 'mana':if(to)mana(s,p,to,t,c);break
 }
}
/** View-only scheduler. One canvas, one RAF, up to three overlapping timelines.
 *  A timer also commits/releases commands when browsers suspend frame callbacks. */
export class FxPlayer{
 private g:CanvasRenderingContext2D|null
 private atlas:HTMLCanvasElement
 private runs:Run[]=[]
 private frame=0
 private previous=0
 private slow=0
 private resized:ResizeObserver
 private view:Window|null
 private ready:boolean
 constructor(private canvas:HTMLCanvasElement){
  this.view=canvas.ownerDocument.defaultView
  this.g=canvas.getContext('2d')
  this.atlas=canvas.ownerDocument.createElement('canvas')
  this.ready=!!this.g&&bake(this.atlas)
  this.resized=new ResizeObserver(()=>{if(this.runs.length)this.resize()})
  this.resized.observe(canvas)
 }
 private resize(){
  const w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight)
  const {width,height}=rasterSize(w,h,this.view?.devicePixelRatio??1)
  if(this.canvas.width!==width)this.canvas.width=width
  if(this.canvas.height!==height)this.canvas.height=height
 }
 private commit(run:Run){
  if(!run.done){run.done=true;run.commit()}
 }
 private release(run:Run){
  this.commit(run)
  if(!run.released){run.released=true;run.resolve()}
 }
 private discard(run:Run){
  run.timers.forEach(clearTimeout);run.motion?.cancel()
  if(!run.released){run.released=true;run.resolve()}
 }
 private draw=(now:number)=>{
  this.frame=0
  if(!this.g||!this.runs.length)return
  const g=this.g
  if(this.previous&&now-this.previous>27)this.slow=Math.min(12,this.slow+2)
  else this.slow=Math.max(0,this.slow-1)
  this.previous=now
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,this.canvas.width,this.canvas.height)
  for(const run of this.runs){
   const age=Math.max(0,now-run.start),{plan,anchors}=run
   if(age>=plan.commit)this.commit(run)
   if(age>=plan.unlock)this.release(run)
   if(age>=plan.end){this.discard(run);continue}
   g.save()
   g.setTransform(this.canvas.width/anchors.w,0,0,this.canvas.height/anchors.h,0,0)
   const scene:Scene={g,atlas:this.atlas,seed:plan.seed,light:this.slow>5||plan.cues.length>7||this.runs.length>2}
   const route=plan.route
   if(route){
    const a=anchors.points.get(route.from),b=anchors.points.get(route.to)
    if(a&&b){
     if(route.kind==='strike')strike(scene,route,a,b,age)
     else paintSpell(scene,route,a,b,age)
    }
   }
   // Paint damage labels last, so a death burst cannot obscure them.
   for(const c of plan.cues)if(c.kind!=='impact')paintCue(scene,c,run,age)
   for(const c of plan.cues)if(c.kind==='impact')paintCue(scene,c,run,age)
   g.restore()
  }
  this.runs=this.runs.filter(r=>now-r.start<r.plan.end)
  if(this.runs.length)this.frame=requestAnimationFrame(this.draw)
  else this.sleep()
 }
 private sleep(){
  this.canvas.dataset.running='false'
  this.canvas.width=this.canvas.height=1
  this.previous=0
 }
 play(plan:Plan,anchors:Anchors,commit:()=>void):Promise<void>{
  if(!this.ready||!plan.end||this.view?.matchMedia('(prefers-reduced-motion: reduce)').matches||this.canvas.ownerDocument.hidden){
   commit();return Promise.resolve()
  }
  this.resize()
  return new Promise(resolve=>{
   while(this.runs.length>=3){
    const old=this.runs.shift()!;this.release(old);this.discard(old)
   }
   const run:Run={plan,anchors,start:clock(this.canvas),done:false,released:false,commit,resolve,timers:[]}
   this.runs.push(run);this.canvas.dataset.running='true'
   const route=plan.route
   if(route?.kind==='strike'&&anchors.attacker){
    const a=anchors.points.get(route.from),b=anchors.points.get(route.to)
    if(a&&b){
     const duration=route.contact+194
     const frames=Array.from({length:22},(_,i)=>{
      const offset=i/21,p=strikePose(a,b,offset*duration,route.contact)
      return {offset,transform:'translate('+p.x+'px,'+p.y+'px) scale('+p.scale+')',zIndex:'5'}
     })
     run.motion=anchors.attacker.animate(frames,{duration,fill:'none'})
    }
   }
   if(plan.commit===0)this.commit(run)
   else run.timers.push(setTimeout(()=>this.commit(run),plan.commit))
   run.timers.push(setTimeout(()=>this.release(run),plan.unlock))
   // In background tabs RAF may never arrive. Release visual memory regardless.
   run.timers.push(setTimeout(()=>{
    this.release(run);this.discard(run);this.runs=this.runs.filter(r=>r!==run)
    if(!this.runs.length){cancelAnimationFrame(this.frame);this.frame=0;this.sleep()}
   },plan.end+80))
   if(!this.frame)this.frame=requestAnimationFrame(this.draw)
  })
 }
 clear(){
  cancelAnimationFrame(this.frame);this.frame=0
  for(const run of this.runs)this.discard(run)
  this.runs=[];this.sleep()
 }
 dispose(){this.clear();this.resized.disconnect();this.atlas.width=this.atlas.height=1}
}
