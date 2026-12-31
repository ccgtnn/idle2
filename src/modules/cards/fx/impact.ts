import {burst,clamp,colors,ease,envelope,glow,n,out,ring,shard,star,tau,type Point,type Scene} from './light'
import {arc} from './spells'
import type {Cue,Route} from './plan'

export function strikePose(a:Point,b:Point,time:number,contact:number){
 const dx=b.x-a.x,dy=b.y-a.y,l=Math.max(1,Math.hypot(dx,dy))
 const pull=ease(time/70)*a.r*.31
 const reach=Math.max(l*.36,l-(a.r+b.r)*.59)
 const travel=out((time-64)/(contact-64))
 const rebound=1-ease((time-contact-18)/176)
 const distance=((reach+pull)*travel-pull)*rebound
 return {x:dx/l*distance,y:dy/l*distance,scale:1+.13*envelope(time/(contact+194),.29,.54)}
}

export function strike(s:Scene,route:Route,a:Point,b:Point,age:number){
 const {g}=s,{contact,tint}=route
 const t=(age-contact)/380,angle=Math.atan2(b.y-a.y,b.x-a.x)
 if(age>60&&age<contact+95){
  const {x,y}=strikePose(a,b,age,contact)
  const len=Math.hypot(x,y)
  g.save();g.translate(a.x,a.y);g.rotate(angle)
  g.globalAlpha*=envelope((age-60)/(contact+35),.24,.53)
  // A narrow tapered streak on either side keeps the attacking portrait visible.
  for(const sign of [-1,1]){
   const w=a.r*sign
   g.beginPath();g.moveTo(0,w*.4);g.quadraticCurveTo(len*.6,w*.88,len,w)
   g.lineTo(len,w*.7);g.closePath();g.fillStyle=colors[tint][1]+'9a';g.fill()
   g.strokeStyle=colors[tint][2];g.lineWidth=1.3;g.stroke()
  }
  g.restore()
 }
 if(t<0||t>=1)return
 g.save();g.translate(b.x,b.y);g.rotate(angle+.86)
 const r=b.r,u=out(t*2.2)
 g.globalAlpha*=envelope(t,.045,.79)
 for(let j=0;j<2;j++){
  const w=r*(j?.18:.37)
  g.beginPath();g.moveTo(-r*1.94,0);g.quadraticCurveTo(-r*.26,-w*2,r*(4.2*u-1.94),-w*.6)
  g.quadraticCurveTo(0,-w,-r*1.94,0);g.fillStyle=j?'#fffde6':'#ffb230';g.fill()
 }
 g.restore()
}
function shield(s:Scene,p:Point,t:number){
 const {g}=s,r=p.r*(.72+out(t*3)*.48)
 g.save();g.translate(p.x,p.y);g.globalAlpha*=envelope(t,.06,.62)
 glow(s,'steel',0,0,r*1.9,.93)
 g.beginPath();g.moveTo(0,-r);g.lineTo(r*.87,-r*.61)
 g.quadraticCurveTo(r*.94,r*.47,0,r*1.14)
 g.quadraticCurveTo(-r*.94,r*.47,-r*.87,-r*.61);g.closePath()
 g.fillStyle='#4a94f06a';g.fill();g.strokeStyle='#defaff';g.lineWidth=2.2;g.stroke()
 g.scale(.84,.84);g.lineWidth=1;g.strokeStyle='#9be3ff';g.stroke()
 g.restore()
}
export function impact(s:Scene,p:Point,t:number,c:Cue){
 const {g}=s,{x,y,r}=p
 const tint=c.armor?'steel':c.tint
 const flash=1-ease(t/.48)
 glow(s,tint,x,y,r*2.14,flash)
 glow(s,tint,x,y,r*2.6,flash,r*.24)
 g.save();g.globalAlpha*=flash
 ring(g,x,y,r*(.3+1.45*out(t*2)),colors[tint][1],1.6)
 g.restore()
 if(c.armor)shield(s,p,t)
 if(tint==='ice'&&!s.light){
  g.save();g.translate(x,y);g.globalAlpha*=envelope(t,.05,.73)
  for(let i=0;i<8;i++){
   g.rotate(.786);const len=r*(.95+n(i)*.84)*out(t*4)
   g.beginPath();g.moveTo(0,0);g.lineTo(len*.4,-len*.13)
   g.lineTo(len*.62,len*.055);g.lineTo(len,0)
   g.lineWidth=1.3;g.strokeStyle='#c5f9ff';g.stroke()
  }
  g.restore()
 }
 burst(s,p,t,tint,tint==='ice'?'shard':'spark',22)
}
export function label(s:Scene,p:Point,t:number,c:Cue){
 const {g}=s
 const armor=c.armor??0,hp=c.amount??0,healthGain=c.healthGain??0,durability=c.durabilityGain??0
 const gain=c.kind==='buff'||c.kind==='mana'||c.kind==='heal'
 if((!hp&&!armor&&!healthGain&&!durability)||t<.04||t>=1)return
 const lift=p.r*(.15+.73*t*t),size=clamp(t*5)*1.26-.26*ease((t-.2)/.23)
 const radius=Math.min(26,p.r*.81)
 g.save();g.translate(p.x,p.y-lift);g.scale(size,size)
 g.globalAlpha*=envelope(t,.12,.27);g.textAlign='center';g.textBaseline='middle'
 g.lineJoin='round';g.font='bold '+radius+'px Georgia,serif'
 const draw=(text:string,y:number,ink:string)=>{
  g.lineWidth=4;g.strokeStyle='#150f17';g.strokeText(text,0,y)
  g.fillStyle=ink;g.fillText(text,0,y)
 }
 if(armor)draw('⛨ '+(gain?'+':'−')+armor,hp||healthGain?-radius*.56:0,'#9feaff')
 if(durability){g.font='bold '+radius*.76+'px Georgia,serif';draw(hp?'+'+hp+'/+'+durability:'+'+durability+' прочн.',0,'#ffe0a0')}
 else if(hp||healthGain)draw(healthGain?(hp?'+'+hp+'/+'+healthGain:'+'+healthGain+' HP'):(hp<0?'−'+Math.abs(hp):(gain?'+':'−')+hp),armor?radius*.56:0,hp<0?'#e4bcff':gain?'#c7ff91':'#fff1cb')
 g.restore()
}
export function depart(s:Scene,p:Point,t:number,c:Cue,image?:HTMLImageElement,to?:Point){
 const {g}=s,recall=c.kind==='bounce'
 const q=recall&&to?arc(p,to,ease(t)):p,r=p.r*(1-ease(t)*.88)
 if(image?.complete&&image.naturalWidth){
  g.save();g.translate(q.x,q.y);g.rotate(t*(recall?1.36:-.32))
  g.globalAlpha*=1-ease((t-.11)/.75)
  const size=Math.min(image.naturalWidth,image.naturalHeight)
  const top=(image.naturalHeight-size)*.26
  g.beginPath();g.arc(0,0,r,0,tau);g.clip()
  g.drawImage(image,(image.naturalWidth-size)/2,top,size,size,-r,-r,r*2,r*2)
  g.restore()
 }
 glow(s,c.tint,q.x,q.y,r*1.7,envelope(t,.11,.8)*.77)
 if(recall){
  ring(g,q.x,q.y,r,'#e4baff',1.4)
  for(let i=1;i<9;i++){
   const trail=arc(p,to??p,ease(t-i*.05))
   glow(s,'violet',trail.x,trail.y,r*.62*(1-i*.09),.5)
  }
 }else{
  burst(s,p,t,c.tint,c.tint==='ice'?'shard':'dust',19)
 }
}
export function summon(s:Scene,p:Point,t:number,c:Cue){
 const {g}=s,{x,y,r}=p
 const [base,mid,hi]=colors[c.tint],legend=c.legendary
 const open=out(t*3.65),fade=envelope(t,.13,.55)
 const rr=r*(legend?1.68:1.27)*(.49+.51*open)
 g.save();g.translate(x,y);g.globalAlpha*=fade
 glow(s,c.tint,0,0,rr*1.76,.56)
 glow(s,c.tint,0,0,rr*1.45,.96,rr*.22)
 if(legend){
  const alpha=g.globalAlpha
  for(let i=0;i<(s.light?7:12);i++){
   const sx=(n(i+13)-.5)*rr*1.8
   const height=r*(1.35+n(i+22)*2.4)*open
   g.globalAlpha=alpha*(.19+.34*n(i))
   glow(s,c.tint,sx,-height*.47,r*(.055+n(i)*.23),1,height*.8)
  }
  g.globalAlpha=alpha
  ring(g,0,0,rr+.5,'#74431c',3.4)
  ring(g,0,0,rr,'#ffe3a1',1.5)
  ring(g,0,0,rr*.89,hi,1)
  for(let i=0;i<8;i++){
   const v=tau*i/8+t*1.75
   ring(g,0,0,rr*.94,mid,2.4,v+.045,v+.61)
   const x=Math.cos(v)*rr,y=Math.sin(v)*rr
   shard(g,x,y,v,i%2?5:11,'gold')
   if(i%2===0)star(g,x,y,6.6,'#fffbe8')
  }
 }
 g.rotate(-t*2)
 for(let i=0;i<6;i++){
  g.rotate(tau/6)
  g.beginPath();g.moveTo(rr*.6,0);g.lineTo(rr*.83,-rr*.2)
  g.lineTo(rr,0);g.lineTo(rr*.83,rr*.2);g.closePath()
  g.fillStyle=base+'44';g.fill();g.strokeStyle=hi;g.lineWidth=.92;g.stroke()
  ring(g,0,0,rr*.77,mid,1.9,.04,.94)
  if(!legend)star(g,rr,0,3.5,hi)
 }
 g.restore()
 burst(s,p,t,c.tint,'dust',legend?31:15)
}
export function mana(s:Scene,from:Point,to:Point,t:number,c:Cue){
 const {g}=s
 for(let i=0;i<13;i++){
  const k=clamp(t*1.57-i*.024),v=arc(from,to,ease(k))
  glow(s,'grove',v.x,v.y,from.r*.74*(1-i/15),.77*envelope(t,.1,.41))
  if(i%3===0)star(g,v.x,v.y,(8-i*.44)*envelope(t),'#ecffd1')
 }
 if(t>.47)label(s,to,(t-.47)/.53,c)
}

export function healLight(s:Scene,p:Point,t:number,c:Cue){
 const {g}=s,{x,y,r}=p,fade=envelope(t,.09,.65)
 glow(s,'grove',x,y,r*2.15,fade*.92)
 glow(s,'gold',x,y-r*.4,r*1.32,fade*.82)
 g.save();g.globalAlpha*=fade
 for(let i=0;i<3;i++){
  const v=clamp(t*1.5-i*.15)
  const rr=r*(.62+.74*out(v))
  ring(g,x,y-r*v*.39,rr,'#d9ffb6',1.1)
  const a=t*5+i*tau/3
  star(g,x+Math.cos(a)*rr,y+Math.sin(a)*rr-r*v*.39,r*.15,'#fffad0')
 }
 g.restore()
 burst(s,p,t,'grove','dust',27);label(s,p,t,c)
}
