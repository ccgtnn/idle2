import type {Wave} from './index'
import {colors} from './jewels'
export function renderer(N:()=>number){
 const unit=()=>700/N()
const x=(i:number)=>((i%N()+N())%N()+.5)*unit(), y=(i:number)=>(Math.floor(i/N())+.5)*unit()
function illuminate(p:CanvasRenderingContext2D,t:number,d:number,guide:number[],busy:boolean,motion:boolean){
 if(guide.length!==2||busy)return
 const [a,b]=guide,pulse=motion?(1+Math.cos(t/200))/2:1
 p.save()
 p.strokeStyle='#fff2a1';p.shadowColor='#ffb619';p.shadowBlur=9+15*pulse
 p.lineWidth=4+3*pulse;p.globalAlpha=.65+.35*pulse
 for(const i of guide){
  p.beginPath();p.roundRect(x(i)-d/2+4,y(i)-d/2+4,d-8,d-8,13);p.stroke()
 }
 p.translate((x(a)+x(b))/2,(y(a)+y(b))/2)
 if(a%N()===b%N())p.rotate(Math.PI/2)
 p.scale(d/100,d/100);p.fillStyle='#251b34';p.lineWidth=2.5;p.shadowBlur=0
 p.beginPath();p.roundRect(-22,-13,44,26,11);p.fill();p.stroke()
 p.stroke(new Path2D('M-13 0H13 M-7 -6L-13 0 -7 6 M7 -6L13 0 7 6'))
 p.restore()
}
function background(p:CanvasRenderingContext2D,count:number,selected:number,guide:number[]){
 const d=unit()
 p.clearRect(0,0,700,700)
 for(let i=0;i<count;i++){
  const marked=selected===i||guide.includes(i)
  p.fillStyle=marked?'#ffcf643b':(i+Math.floor(i/N()))%2?'#24325a85':'#131831a8'
  p.beginPath();p.roundRect(x(i)-d/2+2,y(i)-d/2+2,d-4,d-4,14);p.fill()
  if(marked){p.strokeStyle='#ffe398';p.lineWidth=4;p.stroke()}
 }
}
function obstacles(p:CanvasRenderingContext2D,stones:number[],cave:boolean,chest:boolean){
 const d=unit()
  for(const k of stones){
   p.save();p.translate(x(k),y(k));p.scale(d/100,d/100)
   if(cave){
    p.strokeStyle='#dbfbffda';p.lineWidth=2
    for(let j=0;j<8;j++){
     p.rotate(Math.PI/4);p.beginPath();p.moveTo(0,0);p.lineTo(0,-49);p.stroke()
     for(const r of [19,36,48]){
      p.beginPath();p.moveTo(0,-r);p.quadraticCurveTo(r*.31,-r*.64,r*.707,-r*.707);p.stroke()
     }
    }
    p.restore();continue
   }
   p.lineWidth=10;p.strokeStyle='#77778a';p.fillStyle='#24253a32'
   const stone=new Path2D('M-45 -16 L-24 -42 24 -42 45 -14 40 26 19 42 -33 39 -45 18Z')
   p.fill(stone);p.stroke(stone)
   p.strokeStyle='#ffe1a4';p.lineWidth=2.5;p.stroke(stone)
   p.strokeStyle='#332e45';p.stroke(new Path2D('M-24 -42 L-15 -35 -21 -28 M19 42 L10 35 17 30'))
   p.restore()
  }
  if(chest){
   p.save();p.translate(x(24),y(24));p.fillStyle='#802e10';p.lineWidth=3;p.strokeStyle='#ffe17a'
   p.beginPath();p.roundRect(-29,3,58,37,7);p.fill();p.stroke()
   p.fillStyle='#ffd16a';p.fillRect(-28,16,56,5);p.fillRect(-6,14,12,14);p.restore()
  }
 }
function effects(p:CanvasRenderingContext2D,w:Wave,f:number,chain:number){
 if(f>=1)return
 const d=unit()
 p.save();p.globalCompositeOperation='lighter'
 for(const k of w.removed){
  const color=colors[w.before[k].kind]
  p.save();p.translate(x(k),y(k));p.globalAlpha=(1-f)**2
  p.strokeStyle=color;p.fillStyle=color;p.lineWidth=6*(1-f)
  p.beginPath();p.arc(0,0,d*(.22+f*.75),0,7);p.stroke()
  for(let j=0;j<10;j++){
   const a=k*7+j*2.4,r=d*(.14+(2*f-f*f)*(.55+j%4*.26))
   p.save();p.translate(Math.cos(a)*r,Math.sin(a)*r+55*f*f);p.rotate(a+f*5)
   p.fillStyle=j%3?color:'#fff4c4';p.fillRect(-3,-8,6,16);p.restore()
  }
  if(w.fired.includes(k)){
   const power=w.before[k].power
   const beam=()=>{p.fillStyle=color;p.fillRect(-700,-12,1400,24);p.fillStyle='#fff';p.fillRect(-700,-4,1400,8)}
   if(power==='row'||power==='cross')beam()
   if(power==='column'||power==='cross'){p.rotate(Math.PI/2);beam()}
   if(power==='blast'||power==='nova'){
    p.beginPath();p.arc(0,0,d*(.4+f*3),0,7);p.lineWidth=18;p.stroke()
    if(power==='nova')for(const i of w.removed){
     p.beginPath();p.moveTo(0,0);p.lineTo(x(i)-x(k),y(i)-y(k));p.lineWidth=3;p.stroke()
    }
   }
  }
  p.restore()
 }
 p.restore()
 if(chain>1){
  p.save();p.globalAlpha=Math.min(1,(1-f)*3);p.font='bold 64px Georgia';p.textAlign='center'
  p.strokeStyle='#27123c';p.lineWidth=10;p.fillStyle='#fff2af'
  const label='×'+chain;p.strokeText(label,350,348-f*100);p.fillText(label,350,348-f*100);p.restore()
 }
}
return {background,obstacles,effects,illuminate,x,y,unit}
}
