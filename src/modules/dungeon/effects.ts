import {arrival,fan,point,type Flight,type Point} from './volley'
import type {Wave} from './index'
import {colors} from './jewels'
type Brush=CanvasRenderingContext2D
type Shot={kind:number,path:Flight}
type Hit={center:Point,color:string,time:number,magic:boolean}
const gold='#ffbc37',ruby='#ff3254',violet='#bb68ff'
function flare(p:Brush,x:number,y:number,r:number,color:string){
 const glow=p.createRadialGradient(x,y,0,x,y,r)
 glow.addColorStop(0,'white');glow.addColorStop(.18,color);glow.addColorStop(1,color+'00')
 p.fillStyle=glow;p.fillRect(x-r,y-r,r*2,r*2)
}
function polygon(p:Brush,d:string,c:string){
 p.fillStyle=c;p.fill(new Path2D(d))
}
// Local origin at the tip. The blade faces upward before tangent rotation.
function blade(p:Brush){
 polygon(p,'M0 0 L7 20 5 52 15 48 13 56 3 59 3 68 6 72 0 77 -6 72 -3 68 -3 59 -13 56 -15 48 -5 52 -7 20Z','#61142c')
 polygon(p,'M0 0 L6 20 4 53 0 57 -4 53 -6 20Z','#fffce4')
 polygon(p,'M0 6 L5 21 3 53 0 55Z','#ff8191')
 polygon(p,'M0 14 L2 47 0 52 -2 47Z','#fb2941')
 polygon(p,'M-2 55 H2 V71 H-2Z','#f79539')
 polygon(p,'M-14 49 L0 54 14 49 11 55 0 59 -11 55Z','#ffe385')
 polygon(p,'M0 49 L6 55 0 62 -6 55Z','#ffba36')
 polygon(p,'M0 51 L3 55 0 59 -3 55Z','#ea1942')
 polygon(p,'M0 67 L4 71 0 75 -4 71Z','#ffeb9b')
}
function fly(p:Brush,shot:Shot,age:number){
 const {path,kind}=shot
 if(age<path.delay||age>=arrival)return
 const sword=kind===0,c=colors[kind],tip=point(path,age),back=point(path,age-8)
 const s=Math.min(1,(age-path.delay)/70)
 p.save();p.globalCompositeOperation='lighter';p.lineCap='round'
 let last=tip
 for(let j=1;j<=14;j++){
  const a=1-j/15,q=point(path,age-j*10)
  p.beginPath();p.moveTo(last.x,last.y);p.lineTo(q.x,q.y)
  p.strokeStyle=c;p.lineWidth=a*(sword?17:7);p.globalAlpha=.32*a*s;p.stroke()
  p.lineWidth=a*(sword?4:2);p.strokeStyle=sword?gold:'#ffffff';p.globalAlpha=a*s;p.stroke()
  if(j%2===0){
   p.fillStyle=j%4?c:'#fff1bd'
   const offset=Math.sin(j*13+path.start.x)*j
   p.fillRect(q.x+offset,q.y+Math.cos(j)*j,2.6,2.6)
  }
  last=q
 }
 p.globalAlpha=.85*s;flare(p,tip.x,tip.y,sword?18:12,c)
 if(sword){
  p.translate(tip.x,tip.y)
  p.rotate(Math.atan2(tip.y-back.y,tip.x-back.x)+Math.PI/2)
  p.scale(s,s);p.globalAlpha=.64;flare(p,0,36,30,ruby)
  p.globalAlpha=1;p.globalCompositeOperation='source-over';blade(p)
 }
 p.restore()
}
function burst(p:Brush,h:Hit,age:number){
 const f=age/440
 if(f<0||f>=1)return
 p.save();p.translate(h.center.x,h.center.y)
 p.globalCompositeOperation='lighter'
 p.globalAlpha=(1-f)**3*.85
 flare(p,0,0,h.magic?92:62,h.color)
 p.strokeStyle=h.color;p.lineWidth=(1-f)*4
 p.beginPath();p.arc(0,0,8+Math.sqrt(f)*(h.magic?110:64),0,Math.PI*2);p.stroke()
 for(let i=0;i<(h.magic?42:24);i++){
  const a=i*2.4,d=(18+i%7*14)*(1-(1-f)**3)
  p.save();p.translate(Math.cos(a)*d,Math.sin(a)*d+52*f*f);p.rotate(a)
  p.globalAlpha=(1-f)**1.5;p.fillStyle=i%2?h.color:'#ffe497'
  p.fillRect(0,-1,(1-f)*(i%5+3)*2,1.8);p.restore()
 }
 if(h.color===ruby||h.magic){
  for(const angle of [-.62,.91]){
   p.save();p.rotate(angle);p.scale(.55+Math.min(f*5,1)*.6,1)
   p.globalAlpha=Math.max(0,1-f*2.5)
   polygon(p,'M-88 0 Q-4 13 82 -5 Q12 -6 -88 0',h.color)
   polygon(p,'M-88 0 Q-4 6 82 -5 Q8 -3 -88 0','#fff7d7')
   p.restore()
  }
 }
 p.restore()
}
function arc(p:Brush,from:Point,to:Point,age:number){
 p.save();p.globalCompositeOperation='lighter'
 const f=Math.min(1,age/arrival)
 const target={x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f}
 for(let j=0;j<3;j++){
  p.beginPath();p.moveTo(from.x,from.y)
  for(let i=1;i<=24;i++){
   const u=i/24,noise=Math.sin(i*i*32.47+j*76.53+Math.floor(age/65)*11.8)
   p.lineTo(from.x+(target.x-from.x)*u+noise*Math.sin(Math.PI*u)*(12+j*13),from.y+(target.y-from.y)*u)
  }
  p.lineWidth=10;p.globalAlpha=.22;p.strokeStyle=violet;p.stroke()
  p.lineWidth=j?1.4:3;p.globalAlpha=.92;p.strokeStyle=j?violet:'#fff';p.stroke()
 }
 for(let j=0;j<6;j++){
  const u=(j+1)/8,x=from.x+(target.x-from.x)*u,y=from.y+(target.y-from.y)*u
  const side=j%2?1:-1,spread=side*(24+Math.sin(j+age/57)*12)
  p.beginPath();p.moveTo(x,y);p.lineTo(x+spread,y-13)
  p.lineTo(x+spread*.74,y-24);p.lineTo(x+spread*1.6,y-33)
  p.lineWidth=1.6;p.strokeStyle='#cf95ff';p.globalAlpha=.7*f;p.stroke()
 }
 p.globalAlpha=.9;flare(p,target.x,target.y,32,violet)
 p.translate(from.x,from.y);p.rotate(f*3.14)
 p.strokeStyle='#e5acff';p.lineWidth=1.7
 for(let i=0;i<6;i++){
  p.rotate(Math.PI/3);p.beginPath();p.arc(0,0,15+f*22,0,.81);p.stroke()
  p.fillStyle='#fff';p.fillRect(14+f*22,-2,3,4)
 }
 p.restore()
}
export function stage(layer:HTMLCanvasElement,field:HTMLCanvasElement){
 const p=layer.getContext('2d')!
 let shots:Shot[]=[],hits:Hit[]=[],began=0,bolt:Point[]=[]
 let slash:{at:number,position:Point,index:number}|undefined
 let dirty=false
 function setup(){
  const {width,height}=layer.getBoundingClientRect()
  if(layer.width!==Math.round(width*2)||layer.height!==Math.round(height*2)){
   layer.width=Math.round(width*2);layer.height=Math.round(height*2)
   p.setTransform(2,0,0,2,0,0)
  }
  return width
 }
 function center(selector:string){
  const box=layer.parentElement?.querySelector(selector)?.getBoundingClientRect()
  if(!box)return
  const base=layer.getBoundingClientRect()
  return {x:box.left-base.left+box.width/2,y:box.top-base.top+box.height/2}
 }
 function volley(w:Wave,n:number,t:number){
  const width=setup(),base=layer.getBoundingClientRect(),box=field.getBoundingClientRect()
  const cell=field.clientWidth/n
  began=t;shots=[]
  const targets=['.portrait','[data-stat="armor"]','.player .life','[data-stat="gold"]','.magic','[data-stat="ore"]']
  targets.forEach((selector,kind)=>{
   const starts=w.removed.filter(k=>w.before[k].kind===kind).map(k=>({
    x:box.left-base.left+field.clientLeft+(k%n+.5)*cell,
    y:box.top-base.top+field.clientTop+(Math.floor(k/n)+.5)*cell
   }))
   if(!starts.length)return
   const target=center(selector)
   if(!target)return // A missing HUD anchor must never interrupt a cascade.
   for(const path of fan(starts,target,width))shots.push({path,kind})
  })
 }
 function strike(t:number,magic=false){
  setup()
  const target=center('.portrait')
  if(target)hits.push({center:target,color:magic?violet:ruby,time:t,magic})
 }
 function render(t:number){
  if(!shots.length&&!hits.length&&!bolt.length&&!dirty&&!slash)return
  p.clearRect(0,0,layer.width,layer.height)
  dirty=false
  const age=t-began
  if(age>=arrival){shots=[];bolt=[]}
  for(const shot of shots)fly(p,shot,age)
  if(bolt.length)arc(p,bolt[0],bolt[1],age)
  hits=hits.filter(h=>t-h.time<440)
  for(const h of hits)burst(p,h,t-h.time)
  if(slash){
   const u=(t-slash.at)/245
   if(u>=1)slash=undefined
   else {
    p.save();p.translate(slash.position.x,slash.position.y)
    p.rotate([-.86,.72,-.26][slash.index])
    p.globalCompositeOperation='lighter'
    for(const offset of [-16,0,16]){
     p.save();p.translate(0,offset)
     p.scale(Math.min(1,u*2.1),1)
     p.globalAlpha=Math.min(1,2-2*u)
     polygon(p,'M-87 8 Q-6 -26 99 -8 Q25 6 -87 8',ruby)
     polygon(p,'M-87 8 Q-6 -19 99 -8 Q25 -6 -87 8','#ffce88')
     p.restore()
    }
    p.restore()
   }
  }
  dirty=!!(shots.length||hits.length||bolt.length||slash)
 }
 return {volley,strike,render,
  claw(t:number,index:number){
   setup()
   const position=center('.portrait')
   if(position)slash={at:t,position,index}
  },
  lightning(t:number){
   setup();began=t
   const from=center('.magic'),to=center('.portrait')
   bolt=from&&to?[from,to]:[]
  },
  clear(){slash=undefined;shots=[];hits=[];bolt=[];render(0)}
 }
}
