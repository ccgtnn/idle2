import type {EventKind} from './season'
import type {SeasonKey} from './calendar'

export function hasAtmosphere(weather:EventKind|null,season:SeasonKey){
 return weather==='rain'||weather==='wind'||weather==='sun'||weather==='gold'||season==='autumn'||season==='winter'
}
const frac=(v:number)=>v-Math.floor(v)
const offset=(i:number,salt:number)=>frac((i+1)*salt)
function rain(ctx:CanvasRenderingContext2D,w:number,h:number,t:number){
 const count=Math.min(44,Math.max(20,Math.round(w*h/10500)))
 ctx.lineCap='round'
 for(let band=0;band<2;band++){
  ctx.lineWidth=(band===0?1.05:1.45)*Math.max(.8,w/390)
  ctx.strokeStyle=band===0?'#bceaff99':'#e5faffe0'
  ctx.beginPath()
  for(let i=band;i<count;i+=2){
   const speed=285+offset(i,.37)*135,span=h+28
   const travel=offset(i,.618)*span+t*speed
   const y=frac(travel/span)*span-14
   const x=frac(offset(i,.414)-travel*.13/(w+30))*(w+30)-15
   const length=(9+offset(i,.29)*13)*Math.max(.75,w/390)
   ctx.moveTo(x,y);ctx.lineTo(x-length*.14,y+length)
  }
  ctx.stroke()
 }
}
function leaf(ctx:CanvasRenderingContext2D,x:number,y:number,size:number,rotation:number,autumn:boolean){
 ctx.save()
 ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(size,size)
 ctx.fillStyle=autumn?'#e5b15f':'#9fc44d'
 ctx.beginPath();ctx.moveTo(-.55,.32);ctx.quadraticCurveTo(-.44,-.65,.55,-.32)
 ctx.quadraticCurveTo(.45,.67,-.55,.32);ctx.fill()
 ctx.strokeStyle=autumn?'#ae7439':'#648737';ctx.lineWidth=.09
 ctx.beginPath();ctx.moveTo(-.43,.24);ctx.lineTo(.43,-.24);ctx.stroke()
 ctx.restore()
}
function wind(ctx:CanvasRenderingContext2D,w:number,h:number,t:number){
 for(let i=0;i<6;i++){
  const phase=frac(offset(i,.618)+t/(2.9+offset(i,.37)*1.4))
  const y=h*(.1+offset(i,.43)*.77)+Math.sin(phase*Math.PI*2+i)*h*.035
  leaf(ctx,phase*(w+32)-16,y,w*.029,phase*9+i,false)
 }
}
function motes(ctx:CanvasRenderingContext2D,w:number,h:number,t:number){
 for(let i=0;i<5;i++){
  const phase=frac(offset(i,.618)+t/(3.2+offset(i,.47)*2))
  const x=w*(.10+offset(i,.37)*.78+phase*.06),y=h*(.12+offset(i,.43)*.75)-phase*w*.11
  ctx.globalAlpha=Math.sin(phase*Math.PI)*.85
  const r=Math.max(1.4,w*.005)
  ctx.fillStyle='#f4d46d80';ctx.beginPath();ctx.arc(x,y,r*1.7,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#fffad7';ctx.beginPath();ctx.arc(x,y,r*.7,0,Math.PI*2);ctx.fill()
 }
 ctx.globalAlpha=1
}
function seasonal(ctx:CanvasRenderingContext2D,w:number,h:number,t:number,season:SeasonKey){
 for(let i=0;i<6;i++){
  const phase=frac(offset(i,.618)+t/(7+i%5))
  const x=frac(offset(i,.37)+phase*.12)*w,y=phase*(h+16)-8
  if(season==='autumn')leaf(ctx,x,y,7+i%3,phase*3+i,true)
  else{ctx.fillStyle='#ffffffaa';ctx.beginPath();ctx.arc(x,y,1.7+i%2*.45,0,Math.PI*2);ctx.fill()}
 }
}
// Geometry depends only on dimensions and decorative elapsed time, never gameplay RNG.
export function drawAtmosphere(ctx:CanvasRenderingContext2D,w:number,h:number,ms:number,weather:EventKind|null,season:SeasonKey){
 const t=ms/1000
 if(weather==='rain')rain(ctx,w,h,t)
 else if(weather==='wind')wind(ctx,w,h,t)
 else{
  if(season==='autumn'||season==='winter')seasonal(ctx,w,h,t,season)
  if(weather==='sun'||weather==='gold')motes(ctx,w,h,t)
 }
}
