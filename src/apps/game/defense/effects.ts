import {toRaw} from 'vue'
import {pads,onRoad,end,type Watch,type Battle,type Point} from '../../../modules/defense'

const palette=['#47eaff','#bfecff','#ffca58','#ff6c1b','#ffd498','#35ffdf']
const {sin,cos,PI}=Math,turn=2*PI
type Burst=Point&{age:number,k:number,value:number,kill:boolean}
type Shot=Battle['shots'][number]

export function effects(canvas:HTMLCanvasElement,origin:(s:Shot)=>Point=s=>s.from,mageAt?:(i:number)=>{side:number,frame:number}|undefined){
 const g=canvas.getContext('2d')!
 const ratio=Math.min(.75,Math.max(.5,canvas.clientWidth*Math.min(2,devicePixelRatio)/1152))
 canvas.width=1152*ratio;canvas.height=2048*ratio
 g.scale(ratio,ratio)
 const halos=new Map<string,HTMLCanvasElement>()
 let time=0,bursts:Burst[]=[]
 function glow(x:number,y:number,r:number,color:string){
  let c=halos.get(color)
  if(!c){
   c=document.createElement('canvas');c.width=c.height=96
   const h=c.getContext('2d')!,grad=h.createRadialGradient(48,48,0,48,48,48)
   grad.addColorStop(0,'#ffffff');grad.addColorStop(.18,color+'ee')
   grad.addColorStop(.45,color+'80');grad.addColorStop(1,color+'00')
   h.fillStyle=grad;h.fillRect(0,0,96,96);halos.set(color,c)
  }
  g.drawImage(c,x-r,y-r,r*2,r*2)
 }
 function circle(x:number,y:number,r:number,color:string,line=0){
  g.beginPath();g.arc(x,y,r,0,turn)
  if(line){g.lineWidth=line;g.strokeStyle=color;g.stroke()}
  else{g.fillStyle=color;g.fill()}
 }
 function streak(x:number,y:number,a:number,length:number,w:number,color:string){
  g.save();g.translate(x,y);g.rotate(a)
  g.beginPath();g.moveTo(-length,0);g.lineTo(-w,w/2);g.lineTo(w*.6,0);g.lineTo(-w,-w/2)
  g.closePath();g.fillStyle=color;g.fill();g.restore()
 }
 function star(x:number,y:number,r:number,color:string){
  glow(x,y,r*1.6,color)
  for(let i=0;i<4;i++)streak(x,y,i*PI/2,r,3,'#fffde8')
 }
 function rune(r:number,color:string,angle:number){
  g.save();g.scale(1,.55);g.rotate(angle)
  circle(0,0,r,color+'26');circle(0,0,r,color,4);circle(0,0,r*.78,color,2)
  for(let i=0;i<24;i++){
   g.rotate(turn/24)
   if(i%6===0)star(0,-r,12,color)
   else streak(0,-r*.83,PI/2,r*.12,5,color)
  }
  g.restore()
 }
 // Hourglass centres relative to the platform, in map coordinates.
 const glass=[[0,0],[0,0],[-57,-128],[-57,-142],[-58,-170],[-54,-187],[65,-146]]
 function enchant(frame:number,side:number,t:number){
  if(frame<2||frame>6)return
  g.save()
  g.scale(side,1)
  const [x,y]=glass[frame]
  const charge=(frame-1)/5
  g.globalCompositeOperation='lighter'
  g.globalAlpha=.25+.52*charge
  glow(57,frame===6?-119:-126,26,'#ffcc58')
  star(41+32*((t*2)%1),-126,7,'#fff3be')
  glow(x,y,19+charge*26,'#22edaa')
  for(let j=0;j<8;j++){
   const h=(t*1.45+j*.375+j*.031)%1
   g.globalAlpha=sin(h*PI)*.95
   const dx=cos(j*2.4+h*4)*(12+13*h)
   glow(x+dx,y+20-h*57,6,'#ffad21')
   circle(x+dx,y+20-h*57,2,'#ffed94')
  }
  g.restore()
 }
 function missile(s:Shot,f:number){
  const from=origin(s),{to,k}=s,dx=to.x-from.x,dy=to.y-from.y
  const color=palette[k],arc=k===3||k===4?135:0
  const x=from.x+dx*f,y=from.y+dy*f-4*arc*f*(1-f)
  const a=Math.atan2(dy-4*arc*(1-2*f),dx)
  if(k===2){
   g.save();g.translate(to.x,to.y);rune(46,color,f);g.restore();return
  }
  for(let i=1;i<=9;i++){
   const u=Math.max(0,f-i*.028)
   g.globalAlpha=(10-i)*.062
   if(k===3){
    const sx=from.x+dx*u,sy=from.y+dy*u-4*arc*u*(1-u)
    g.globalAlpha*=.55
    circle(sx,sy-i,6+i,'#4b3943')
    if(i%2)glow(sx+sin(i*4)*9,sy,10-i,'#ff8b21')
    continue
   }
   glow(from.x+dx*u,from.y+dy*u-4*arc*u*(1-u),16-i,color)
  }
  g.globalAlpha=1
  if(k===1&&from!==s.from){
   // Three visible needles share one impact and one damage event.
   const spread=Math.min(26,Math.hypot(dx,dy)*.13)*sin(PI*f)
   for(const n of [-1,0,1]){
    const px=x-n*spread*sin(a),py=y+n*spread*cos(a)
    const angle=a+n*.36*cos(PI*f)
    glow(px,py,17,color)
    streak(px,py,angle,37,8,'#244b68')
    streak(px,py,angle,32,5,'#efffff')
   }
   return
  }
  if(arc){
   g.save();g.translate(x,y);g.rotate(f*6)
   circle(0,0,19,'#322337');circle(0,0,15,k===3?'#4d4758':'#ac9071')
   circle(-5,-7,5,'#ffffff99')
   if(k===3){streak(0,-24,-PI/2,13,6,'#452413');star(0,-27,14,'#ffb223')}
   g.restore()
  }else if(k===5)star(x,y,19,color)
  else{
   glow(x,y,20,color)
   streak(x,y,a,k?44:77,k?8:14,'#174968')
   streak(x,y,a,k?38:66,k?5:10,color)
   streak(x,y,a,29,4,'#ffffff')
  }
 }
 function burst(e:Burst,show:boolean){
  const {k,x,y,value,kill}=e,t=e.age/670,p=Math.sqrt(t)
  const color=palette[k>=7?k-7:k]||'#ffdb69'
  g.save();g.translate(x,y)
  if(k===14){
   // The hands wind backwards and ease to a stop.
   const r=110*(.68+.32*Math.min(1,p*1.8))
   g.globalAlpha=Math.min(1,2.6*(1-t))
   rune(r,'#35ffdf',0)
   g.scale(1,.55)
   const a=-PI/2+turn*(1-t)**3
   streak(r*.74*cos(a),r*.74*sin(a),a,r*.74,9,'#fff2b0')
   streak(r*.5*cos(a/4),r*.5*sin(a/4),a/4,r*.5,12,'#ffcb62')
   star(0,0,16,'#ffdc84')
   g.restore();return
  }
  if(k===13){
   for(let i=0;i<7;i++){
    const a=i*2.4
    g.globalAlpha=.32*sin(PI*t)
    circle(cos(a)*60*p,sin(a)*36*p-76*t,19+20*t,'#503c40')
    g.globalAlpha=(1-t)**3
    glow(cos(a)*62*p,sin(a)*47*p,75*(1-t),i%2?'#ff5920':'#ffbd33')
    g.globalAlpha=1-t
    const ex=cos(a)*116*p,ey=sin(a)*83*p+92*t*t-87*t
    glow(ex,ey,11*(1-t),'#ff6c12')
    circle(ex,ey,3*(1-t),'#fff2a1')
   }
   g.globalAlpha=(1-t)**2
   circle(0,0,124*p,'#ffb74b',7*(1-t))
   if(t<.32)star(0,0,86*(1-t/.32),'#ff9020')
   g.restore();return
  }
  if(k>=7){if(t<.22){g.globalAlpha=1-t/.22;star(0,0,24,color)}g.restore();return}
  if(!value&&(k===2||k===6)){
   g.globalAlpha=Math.min(1,(1-t)*2)
   rune((k===2?60:109)*(.7+.3*p),color,t*1.45)
  }
  if(!value&&k===2){
   g.save();g.scale(1,.72)
   for(let j=0;j<2;j++){
    g.save();g.rotate(j*PI)
    const gap=Math.max(0,1-t*5)*29
    g.translate(0,-gap)
    for(const [c,w] of [['#482616',12],['#f3af4a',7]] as const){
     g.beginPath();g.arc(0,0,39,PI,turn)
     g.strokeStyle=c;g.lineWidth=w;g.stroke()
    }
    for(let i=0;i<5;i++)streak((i-2)*12,-3,PI/2,18,12,'#ffce74')
    g.restore()
   }
   g.restore()
  }
  if(!value&&k===4){
   g.globalAlpha=(1-t)**2
   circle(0,0,86*p,color,7*(1-t))
   for(let i=0;i<7;i++){
    const a=i*2.4
    glow(cos(a)*64*p,sin(a)*48*p,68*(1-t),i%2?color:'#ffc637')
   }
  }
  if(!value&&t<.36&&k!==3){
   g.globalAlpha=1-t/.36
   star(0,0,39*(1-t),color)
  }
  if(k===6)for(let i=0;i<12;i++){
   const a=i*2.4+x,r=(34+(i*41%66))*p
   g.globalAlpha=1-t
   streak(r*cos(a),-t*(110+i*7),a,24*(1-t),6,i%2?color:'#fff9cc')
  }
  if(kill){
   const coinX=33+26*t,coinY=-112*t-34*sin(PI*t)
   g.globalAlpha=Math.min(1,4*(1-t))
   glow(coinX,coinY,27,'#ffb116')
   g.save();g.translate(coinX,coinY);g.scale(.25+.75*Math.abs(cos(t*turn)),1)
   circle(0,0,13,'#8e4716');circle(0,-2,12,'#ffc831');circle(0,-2,8,'#ffe989',3)
   g.restore()
  }
  if(value&&show){
   g.globalAlpha=Math.min(1,3*(1-t))
   g.textAlign='center';g.font='bold 38px system-ui';g.lineWidth=6
   g.strokeStyle='#40162a';g.fillStyle=kill?'#ffe46a':'#ffebe4'
   g.strokeText('−'+value,0,-38-p*68);g.fillText('−'+value,0,-38-p*68)
  }
  g.restore()
 }
 function add(p:Point,k:number,value=0,kill=false){
  bursts.push({x:p.x,y:p.y,age:0,k,value,kill})
  if(bursts.length>48)bursts.shift()
 }
 let landing:Shot[]=[]
 function tick(b:Battle){
  // One area effect per projectile, even when several bugs are hit.
  for(const shot of landing)if(shot.ticks===0)add(shot.to,shot.k===3?13:shot.k===5?14:shot.k)
  landing=b.shots.filter(s=>s.k>=2&&s.ticks===1)
  for(const f of b.fx)if(f.ticks===10)add(f,f.k,f.value,f.kill)
  for(const s of b.shots)if(s.total===s.ticks)add(origin(s),7+s.k)
 }
 function draw(dt:number,b:Battle,fraction:number,show:boolean,swarm?:(g:CanvasRenderingContext2D,dt:number,b:Battle,fraction:number,clock?:number)=>void,world?:Watch['world']){
  time+=dt
  g.clearRect(0,0,1152,2048)
  const t=time/1000
  g.save()
  g.globalCompositeOperation='lighter'
  g.globalAlpha=.25+.13*sin(t*2)
  glow(128,375,112,'#9e38ff');glow(454,195,78,'#ba52ff')
  for(let i=0;i<30;i++){
   const u=(i*.618+t*.23)%1
   g.globalAlpha=.76*sin(u*PI)
   glow(240+sin(31*i+t*.6)*222,472-u*315,6+i%8,'#cf6aff')
  }
  for(let i=0;i<18;i++){
   g.globalAlpha=Math.max(0,sin(i*3+t*1.5))*.78
   glow(574+500*cos(i*2.4+t*.07),1050+710*sin(i*4.31)+22*sin(t+i),9,'#ffe561')
  }
  g.restore()
  if(world){
   g.save()
   for(const z of world.zones){
    g.strokeStyle=z.kind==='fire'?'#ff9d3540':z.kind==='ice'?'#79dfff40':'#75d64d40'
    g.lineWidth=48;g.lineCap='round';g.beginPath()
    const lo=Math.max(0,z.d-z.r),hi=Math.min(end,z.d+z.r)
    const first=onRoad(lo);g.moveTo(first.x,first.y)
    for(let d=lo+35;d<hi;d+=35){const p=onRoad(d);g.lineTo(p.x,p.y)}
    const last=onRoad(hi);g.lineTo(last.x,last.y);g.stroke()
   }
   for(const p of world.traps){
    g.fillStyle='#342330';g.beginPath();g.arc(p.x,p.y,16,0,2*PI);g.fill()
    g.fillStyle='#ffcf7e';g.beginPath();g.arc(p.x,p.y,8,0,2*PI);g.fill()
   }
   for(const line of world.lines){
    g.globalAlpha=(6-line.age)/8;g.strokeStyle=line.color;g.lineWidth=5
    g.beginPath()
    if(line.tx!==undefined){g.moveTo(line.x,line.y);g.lineTo(line.tx,line.ty!)}
    else g.arc(line.x,line.y,(line.r??60)*(line.age+1)/6,0,2*PI)
    g.stroke()
   }
   g.restore()
  }
  swarm?.(g,dt,toRaw(b),fraction,world?.clock)
  b.units.forEach((u,i)=>{
   if(!u)return
   const {x,y}=pads[i]
   g.save();g.translate(x,y)
   const mage=u.hero.skill===5?mageAt?.(i):undefined
   if(mage)enchant(mage.frame,mage.side,t)
   if(u.acid)rune(72,'#aff740',-t)
   for(let j=0;j<u.level;j++)glow(68*cos(t+j*turn/u.level),29*sin(t+j*turn/u.level),10,palette[u.hero.skill]??'#ffda88')
   g.restore()
  })
  for(const s of b.shots)missile(s,(s.total-s.ticks+fraction)/s.total)
  bursts=bursts.filter(e=>(e.age+=dt)<670)
  for(const e of bursts)burst(e,show)
 }
 return {draw,tick,place:(i:number)=>add(pads[i],6),reset:()=>{bursts=[];landing=[]}}
}
