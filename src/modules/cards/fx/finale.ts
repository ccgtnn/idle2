// Terminal effects use the actual image of the defeated hero. Geometry is baked
// once; the same sixteen pieces cover the portrait at rest and separate in flight.
import {burst,clamp,ease,envelope,glow,n,out,ring,star,tau,type Pen,type Point,type Scene} from './light'

type XY={x:number;y:number}
type Fragment={polygon:readonly XY[];center:XY;angle:number}
const polar=(a:number,r:number):XY=>({x:Math.cos(a)*r,y:Math.sin(a)*r})
const angles=Array.from({length:8},(_,i)=>i*tau/8+(n(i+11)-.5)*.29)
const inner=angles.map((a,i)=>polar(a,.32+.24*n(i+37)))
const center={x:.09,y:-.07}
export const fragments:readonly Fragment[]=angles.flatMap((a,i)=>{
 const j=(i+1)%angles.length,b=angles[j]+(j===0?tau:0)
 const rim=[polar(a,1.06),polar((a+b)/2,1.06),polar(b,1.06)]
 return [[center,inner[i],inner[j]],[inner[i],...rim,inner[j]]].map(polygon=>{
  const c=polygon.reduce((v,q)=>({x:v.x+q.x/polygon.length,y:v.y+q.y/polygon.length}),{x:0,y:0})
  return {polygon,center:c,angle:Math.atan2(c.y-center.y,c.x-center.x)}
 })
})
export function fragmentPose(index:number,t:number,seed:number){
 const f=fragments[index],k=(index+seed%257*13)%257
 const u=clamp((t-.23)/.77),travel=out(u)*(.95+n(k)*1.7)
 return {x:f.center.x+Math.cos(f.angle)*travel,y:f.center.y+Math.sin(f.angle)*travel+1.63*u*u,
  angle:(n(k+1)-.5)*3.8*u,alpha:1-ease((u-.43)/.57)}
}
function polygon(g:Pen,points:readonly XY[],r:number){
 g.beginPath();points.forEach((p,i)=>i?g.lineTo(p.x*r,p.y*r):g.moveTo(p.x*r,p.y*r));g.closePath()
}
function portrait(g:Pen,img:HTMLImageElement|undefined,r:number){
 if(img?.complete&&img.naturalWidth){
  const size=Math.min(img.naturalWidth,img.naturalHeight)
  g.drawImage(img,(img.naturalWidth-size)*.5,(img.naturalHeight-size)*.16,size,size,-r,-r,r*2,r*2)
 }else{g.fillStyle='#221c25';g.fillRect(-r,-r,r*2,r*2)}
}
function circle(g:Pen,r:number){g.beginPath();g.arc(0,0,r,0,tau);g.clip()}
export function heroFracture(s:Scene,p:Point,t:number,img?:HTMLImageElement){
 const {g}=s,{x,y,r}=p
 if(t<.23){
  // Keep the photograph whole through the initial hit. The cracks brighten
  // progressively, then all textured pieces split on the same frame.
  g.save();g.translate(x,y);circle(g,r);portrait(g,img,r)
  const shine=ease(t/.16)
  g.globalAlpha*=shine
  for(const f of fragments){
   polygon(g,f.polygon,r);g.lineWidth=3.4;g.strokeStyle='#24192c';g.stroke()
   g.lineWidth=1.1;g.strokeStyle='#fff1c5';g.stroke()
  }
  g.restore()
  glow(s,'gold',x+r*center.x,y+r*center.y,r*1.4,shine*.74)
 }else{
  for(let i=0;i<fragments.length;i++){
   const f=fragments[i],pose=fragmentPose(i,t,s.seed)
   g.save();g.globalAlpha*=pose.alpha
   g.translate(x+pose.x*r,y+pose.y*r);g.rotate(pose.angle);g.translate(-f.center.x*r,-f.center.y*r)
   circle(g,r);polygon(g,f.polygon,r);g.clip()
   portrait(g,img,r)
   g.lineWidth=2;g.strokeStyle='#ffe6b3';g.stroke()
   g.restore()
  }
  const u=(t-.23)/.77
  glow(s,'gold',x,y,r*2.6,(1-ease(u/.48))*.9,r*.95)
  g.save();g.globalAlpha*=envelope(u,.035,.66)
  ring(g,x,y,r*(.8+2.8*out(u)),'#ffd7a6',2.1*(1-u))
  g.restore()
  burst(s,p,u,'gold','shard',28);burst(s,p,u,'gold','spark',23)
 }
}
export function heroVictory(s:Scene,p:Point,t:number){
 const {g}=s,{x,y,r}=p
 const rise=out(t*3.2),fade=envelope(t,.13,.35)
 // Soft shafts and a gilded corona instead of whitening out the hero's face.
 glow(s,'gold',x,y-r*.8,r*2.4,fade*.67,r*3.2)
 glow(s,'gold',x,y+r*.6,r*2.25,fade*.54,r*1.25)
 g.save();g.translate(x,y);g.globalAlpha*=fade
 for(let i=0;i<(s.light?8:12);i++){
  const a=i*tau/(s.light?8:12)+t*.23
  const radius=r*(1.8+n(i+76)*1.15)*rise
  g.save();g.rotate(a);g.beginPath();g.moveTo(r*.94,-r*.045)
  g.lineTo(radius,0);g.lineTo(r*.94,r*.045);g.closePath()
  g.fillStyle=i%3?'#ffd56b99':'#fff8d5db';g.fill();g.restore()
 }
 ring(g,0,0,r*1.06,'#fff4c0',2.4)
 ring(g,0,0,r*(1.14+.25*rise),'#eab456',1)
 for(let i=0;i<(s.light?7:13);i++){
  const k=i+19,a=i*2.39996+t*.53,d=r*(1.14+n(k)*.73)
  const sx=Math.cos(a)*d,sy=Math.sin(a)*d-r*t*1.1
  const twinkle=.3+.7*Math.abs(Math.sin(t*8+i))
  star(g,sx,sy,(2+n(k+31)*4)*twinkle,'#fff6ce')
  if(i%3===0)glow(s,'gold',sx,sy,r*.3,twinkle*.6)
 }
 g.restore()
 burst(s,p,t,'gold','dust',26)
}
