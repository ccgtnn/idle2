import {burst,clamp,colors,ease,envelope,glow,n,out,ring,shard,snowflake,star,tau,type Point,type Scene} from './light'
import type {Route,Tint} from './plan'

// A quadratic arc shared by the head, the two spinning filaments and their wake.
export function arc(a:Point,b:Point,t:number){
 const bend=4*t*(1-t)*.115
 return {x:a.x+(b.x-a.x)*t+(b.y-a.y)*bend,y:a.y+(b.y-a.y)*t-(b.x-a.x)*bend}
}
function wake(s:Scene,from:Point,to:Point,t:number,r:number,tint:Tint){
 const {g}=s,fire=tint==='flame',dx=to.x-from.x,dy=to.y-from.y
 const len=Math.max(1,Math.hypot(dx,dy)),nx=-dy/len,ny=dx/len
 const [base,mid,hi]=colors[tint]
 const width=fire?.62:.38,tail=Math.min(.95,220/len)
 const fade=1-ease((t-1)/.42)
 g.save();g.globalAlpha*=fade;g.lineCap='round'
 for(let i=0;i<(s.light?2:4);i++){
  const phase=i*2.4+t*11
  g.beginPath()
  for(let j=0;j<=24;j++){
   const v=j/24,u=t-tail*v
   if(u<0||u>1)continue
   const {x,y}=arc(from,to,u)
   const wave=i===0?0:Math.sin(phase-v*(fire?16:10))*Math.sin(v*Math.PI)*r*width
   g.lineTo(x+wave*nx,y+wave*ny)
  }
  g.lineWidth=r*(i===0?.43:.18);g.strokeStyle=base+(fire?'75':'38');g.stroke()
  g.lineWidth=r*(i===0?.15:.04);g.strokeStyle=i===0?mid+'ce':hi+'ad';g.stroke()
 }
 for(let i=0;i<(s.light?17:34);i++){
  const v=n(i+17),u=t-tail*v
  if(u<0||u>1)continue
  const q=arc(from,to,u),w=(n(i+47)-.5)*r*v*2.5
  const x=q.x+w*nx,y=q.y+w*ny-v*v*r*(fire?1:.1)
  if(fire)glow(s,tint,x,y,r*(1-v)*(.35+n(i)*.43),.92)
  if(i%3===0)star(g,x,y,(1-v)*r*.21,hi)
  else{g.fillStyle=i%2?hi:mid;g.fillRect(x,y,1.8,1.8)}
 }
 g.restore()
}
function pearl(s:Scene,x:number,y:number,r:number,t:number){
 const {g}=s
 glow(s,'ice',x,y,r*2.7,.91)
 g.save();g.translate(x,y);g.rotate(t*3)
 const glass=g.createRadialGradient(-r*.3,-r*.45,0,0,0,r)
 glass.addColorStop(0,'#eaffff');glass.addColorStop(.28,'#73dfff');glass.addColorStop(.76,'#2568bea8');glass.addColorStop(1,'#aefaff')
 g.fillStyle=glass;g.beginPath();g.arc(0,0,r,0,tau);g.fill()
 ring(g,0,0,r,'#f2ffff',1.5)
 ring(g,0,0,r*.83,'#ffffffba',1.6,3.4,4.64)
 snowflake(g,0,0,r*.74,t*.48)
 star(g,r*.68,-r*.73,r*.52,'#fff')
 g.restore()
}
function ember(s:Scene,x:number,y:number,r:number,a:number,t:number){
 const {g}=s
 g.save();g.translate(x,y);g.rotate(a)
 // Flame tongues follow the projectile instead of rising along the screen axis.
 for(let i=0;i<9;i++){
  const h=(i%2?1:-1)*r*(.52+n(i)*.74)
  const l=r*(1.2+1.7*n(i+6)+.43*Math.sin(i+t*22))
  g.beginPath();g.moveTo(r*.68,0)
  g.bezierCurveTo(r*.48,h*1.8,-l*.67,h*.31,-l,h*1.16)
  g.quadraticCurveTo(-l*.48,h*.03,0,-h*.32)
  g.fillStyle=i%3===0?'#ffcf41ab':i%3===1?'#ff3e00ca':'#ff7d06df';g.fill()
 }
 glow(s,'flame',0,0,r*3.6,.98);glow(s,'gold',0,0,r*1.45)
 for(let i=0;i<4;i++){
  const angle=i*1.57+t*14
  ring(g,0,0,r*(.56+i*.12),'#fff4b4cd',1.7,angle,angle+1.85)
 }
 g.restore()
}
function blizzard(s:Scene,p:Point,age:number){
 const {g}=s,r=p.r,t=clamp((age+380)/840),fade=envelope(t,.34,.49)
 const extent=4.4*r
 g.save();g.globalAlpha*=fade
 glow(s,'ice',p.x,p.y,extent*1.29,.59,r*1.58)
 for(let i=0;i<5;i++){
  const v=t*7+i*1.23
  g.beginPath();g.moveTo(p.x-extent,p.y+r*Math.sin(v))
  g.bezierCurveTo(p.x-extent*.4,p.y-1.5*r*Math.cos(v),p.x+extent*.35,p.y+1.45*r*Math.sin(v),p.x+extent,p.y-r*Math.cos(v))
  g.lineWidth=i===0?4:1;g.strokeStyle=i?'#bdf8ffb0':'#4787ff9a';g.stroke()
 }
 for(let i=0;i<(s.light?26:53);i++){
  const u=(n(i)+t*(.68+n(i+4)*.53))%1
  const x=p.x+extent*(2*u-1),y=p.y+r*((n(i+41)-.5)*2.5+.45*Math.sin(6*u+i))
  if(i%8===0)snowflake(g,x,y,r*(.13+.23*n(i)),t*3+i)
  else star(g,x,y,1.3+2*n(i+82),'#e5ffff')
 }
 const rise=out((age+90)/185)*ease((455-age)/330)
 for(let i=0;i<18&&rise>0;i++){
  const x=p.x+(i-8.5)*r*.448,y=p.y+r*.97
  const size=r*(.39+n(i+29)*.78)*rise
  shard(g,x,y-size*.55,-1.57+.33*Math.sin(i*3.8),size)
 }
 g.restore()
}
export function paintSpell(s:Scene,route:Route,a:Point,b:Point,age:number){
 const {g}=s,{tint,start,contact,kind}=route
 const t=(age-start)/(contact-start),r=Math.min(a.r,b.r)
 const gather=clamp(age/start)
 if(t<.26){
  const k=gather*(1-ease(t/.26))
  glow(s,tint,a.x,a.y,r*1.8,k*.86)
  ring(g,a.x,a.y,r*(1.45-gather*.86),colors[tint][2],1.7*k)
 }
 if(kind==='squall'){blizzard(s,b,age-contact);return}
 if(t<0||t>1.42)return
 wake(s,a,b,t,r,tint)
 if(t>1)return
 const q=arc(a,b,t),heading=Math.atan2(b.y-a.y,b.x-a.x)-Math.atan(.46*(1-2*t))
 if(kind==='pearl')pearl(s,q.x,q.y,r*.49,t)
 else if(kind==='ember')ember(s,q.x,q.y,r*.66,heading,t)
 else if(kind==='heal'){
  glow(s,'grove',q.x,q.y,r*1.9,.9);glow(s,'gold',q.x,q.y,r*.95,.85)
  star(g,q.x,q.y,r*.71,'#fffddc')
  for(let i=0;i<5;i++){
   const a=i*tau/5+t*8
   star(g,q.x+Math.cos(a)*r*.73,q.y+Math.sin(a)*r*.73,r*.16,'#faffce')
  }
 }
 else if(kind==='lance'){
  glow(s,'ice',q.x,q.y,r*1.44)
  for(const sign of [-1,1]){
   const angle=heading+.36*sign
   shard(g,q.x-Math.cos(angle)*r*.72,q.y-Math.sin(angle)*r*.72,heading-sign*.16,r*.54)
  }
  shard(g,q.x,q.y,heading,r*1.12);star(g,q.x,q.y,r*.46,'#fff')
 }else{
  glow(s,'violet',q.x,q.y,r*1.36)
  star(g,q.x,q.y,r*.6,'#fff')
  for(let i=0;i<3;i++){
   const a=t*12+i*tau/3
   shard(g,q.x+Math.cos(a)*r*.5,q.y+Math.sin(a)*r*.5,a+1.57,r*.23,'violet')
  }
 }
}
export function freeze(s:Scene,p:Point,t:number){
 const {g}=s,{x,y,r}=p
 const size=r*(.6+.72*out(t*3))
 glow(s,'ice',x,y,r*2.38,envelope(t,.04,.85)*.92)
 g.save();g.globalAlpha*=envelope(t,.07,.65)
 ring(g,x,y,size,'#dfffffc7',1.35)
 snowflake(g,x,y,size*1.18,t*.46)
 for(let i=0;i<12;i++){
  const a=i*tau/12+t*.46
  shard(g,x+size*Math.cos(a),y+size*Math.sin(a),a,size*(i%2?.23:.44))
 }
 g.restore()
 burst(s,p,t,'ice','shard',24)
}
