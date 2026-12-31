import type {Tint} from './plan'

export type Pen=CanvasRenderingContext2D
export interface Point{x:number;y:number;r:number}
export type Scene={g:Pen;atlas:HTMLCanvasElement;light:boolean;seed:number}
export const tau=Math.PI*2
export const clamp=(v:number)=>Math.max(0,Math.min(1,v))
export const ease=(t:number)=>{const u=clamp(t);return u*u*(3-2*u)}
export const out=(t:number)=>1-(1-clamp(t))**3
export const envelope=(t:number,attack=.08,release=.48)=>ease(t/attack)*ease((1-t)/release)
// A stable distribution: dropping a frame never changes the path of a fleck.
const scatter=Array.from({length:257},(_,i)=>{const f=Math.sin(i*13.37+79.14)*8493.741;return f-Math.floor(f)})
export const n=(i:number)=>scatter[i%257]
export const colors={
 ice:['#226aff','#59dbff','#e9ffff'],flame:['#ff2306','#ff921e','#fff3a5'],
 gold:['#ed7715','#ffcf60','#fffae1'],grove:['#069568','#7cffac','#ebffbf'],
 violet:['#6925ff','#c375ff','#ffe5ff'],blight:['#327522','#9be543','#eeffd2'],
 steel:['#394fdc','#77afff','#ecfeff']
} as const
const strip=Object.keys(colors) as Tint[]
const cell=96
// Seven radial stamps are baked once per battle; no per-particle gradients or canvas filters.
export function bake(atlas:HTMLCanvasElement){
 atlas.width=cell*strip.length;atlas.height=cell
 const g=atlas.getContext('2d')
 if(!g)return false
 strip.forEach((key,i)=>{
  const [dark,bright,core]=colors[key]
  const r=cell/2,x=r+i*cell
  const a=g.createRadialGradient(x,r,0,x,r,r)
  a.addColorStop(0,core);a.addColorStop(.11,bright+'ef');a.addColorStop(.36,dark+'82')
  a.addColorStop(.68,dark+'25');a.addColorStop(1,dark+'00')
  g.fillStyle=a;g.fillRect(i*cell,0,cell,cell)
 })
 return true
}
export function glow({g,atlas}:Scene,tint:Tint,x:number,y:number,r:number,alpha=1,ry=r){
 if(r<=0||ry<=0||alpha<=0)return
 const opacity=g.globalAlpha,mode=g.globalCompositeOperation
 g.globalAlpha*=clamp(alpha);g.globalCompositeOperation='lighter'
 g.drawImage(atlas,strip.indexOf(tint)*cell,0,cell,cell,x-r,y-ry,r*2,ry*2)
 g.globalAlpha=opacity;g.globalCompositeOperation=mode
}
export function ring(g:Pen,x:number,y:number,r:number,ink:string,width:number,from=0,to=tau){
 if(r<=0||width<=0)return
 g.beginPath();g.arc(x,y,r,from,to);g.lineWidth=width;g.strokeStyle=ink;g.stroke()
}
export function star(g:Pen,x:number,y:number,r:number,ink:string){
 g.fillStyle=ink;g.beginPath();g.moveTo(x,y-r)
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2
  g.lineTo(x+Math.cos(a-.785)*r*.21,y+Math.sin(a-.785)*r*.21)
  g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
 }
 g.fill()
}
export function shard(g:Pen,x:number,y:number,a:number,size:number,tint:Tint='ice'){
 const [base,mid,hi]=colors[tint]
 const dx=Math.cos(a)*size,dy=Math.sin(a)*size
 // Tapered gemstone with a narrow white specular edge.
 g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(x-dx*.37+dy*.29,y-dy*.37-dx*.29)
 g.lineTo(x-dx*.77,y-dy*.77);g.lineTo(x-dx*.37-dy*.29,y-dy*.37+dx*.29);g.closePath()
 g.fillStyle=base;g.fill()
 g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(x-dx*.37+dy*.29,y-dy*.37-dx*.29)
 g.lineTo(x-dx*.77,y-dy*.77);g.lineTo(x-dx*.13,y-dy*.13)
 g.fillStyle=mid;g.fill()
 g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(x-dx*.13,y-dy*.13)
 g.lineTo(x-dx*.37+dy*.29,y-dy*.37-dx*.29);g.fillStyle=hi;g.fill()
 g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(x-dx*.37-dy*.29,y-dy*.37+dx*.29)
 g.lineTo(x-dx*.13,y-dy*.13);g.fillStyle=mid+'a8';g.fill()
}
export function snowflake(g:Pen,x:number,y:number,r:number,a:number){
 g.save();g.translate(x,y);g.rotate(a);g.beginPath()
 for(let i=0;i<6;i++){
  g.rotate(tau/6);g.moveTo(0,0);g.lineTo(0,-r)
  for(const side of [-1,1]){
   g.moveTo(0,-r*.57);g.lineTo(r*.26*side,-r*.79)
   g.moveTo(0,-r*.27);g.lineTo(r*.18*side,-r*.17);g.lineTo(0,0)
  }
 }
 g.lineWidth=Math.max(.85,r*.072);g.strokeStyle='#e8ffff';g.stroke();g.restore()
}
// Particle count is bounded for the entire scene by the small-board preset.
export function burst(s:Scene,p:Point,t:number,tint:Tint,mode:'spark'|'shard'|'thaw'|'dust',count:number){
 const {g,seed}=s,[,mid,hi]=colors[tint]
 const base=g.globalAlpha
 const limit=s.light?Math.ceil(count*.52):count
 for(let i=0;i<limit;i++){
  const k=i+seed*7,a=i*2.39996+n(k)*.38
  const u=clamp((t-n(k+18)*.11)*(1.08+n(k+74)*.33))
  if(u===0||u===1)continue
  const d=p.r*((mode==='thaw'?.83:.17)+out(u)*(.58+n(k+3)*(mode==='thaw'?.48:1.68)))
  const dx=Math.cos(a),dy=Math.sin(a)
  const x=p.x+d*dx,y=p.y+d*dy+p.r*u*u*(mode==='dust'?-1.75:mode==='thaw'?1.85:.67)
  const size=p.r*(.08+n(k+6)*.24)*(1-u*.78)
  g.globalAlpha=base*envelope(u,.07,.5)
  if(mode==='spark'){
   const len=size*(.9+n(k+1)*2.4)
   g.beginPath();g.moveTo(x,y);g.lineTo(x-dx*len,y-dy*len)
   g.lineWidth=.7+1.6*n(k+50)*(1-u);g.strokeStyle=i%3?mid:hi;g.stroke()
  }else if(mode==='dust')star(g,x,y,size*.57,i%3?hi:mid)
  else shard(g,x,y,a+u*(i%2?-3:3),size,tint)
  if(i%4===0)glow(s,tint,x,y,size*2.4,.8)
 }
 g.globalAlpha=base
}
