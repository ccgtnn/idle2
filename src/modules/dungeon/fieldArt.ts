import type {Battle} from './battle'
export function ornaments(p:CanvasRenderingContext2D,f:Battle,n:number,t:number){
 const d=f.depths
 if(!d)return
 const u=700/n
 p.save()
 p.scale(u/100,u/100)
 const x=(k:number)=>k%n*100+50,y=(k:number)=>Math.floor(k/n)*100+50
 const color={tiger:'#ffac66',cel:'#93ddff',flora:'#a1fb94',iskra:'#ff7959',astra:'#ddadff',solo:'#fff'}[f.hero]
 if(d.marks.length>1&&['tiger','cel'].includes(f.hero)){
  p.strokeStyle=color;p.lineWidth=2;p.setLineDash([5,7]);p.globalAlpha=.66
  p.beginPath();d.marks.forEach(i=>p.lineTo(x(i),y(i)));p.stroke()
  p.setLineDash([]);p.globalAlpha=1
 }
 for(const [j,i] of d.marks.entries()){
  const active=f.hero!=='tiger'||j===0
  const text=f.hero==='tiger'?String(4-d.marks.length+j):f.hero==='cel'?'✦':f.hero==='flora'?d.buds.includes(i)?'✿':'♧':f.hero==='iskra'?'✹':d.reverse?'↑':'↓'
  p.save();p.translate(x(i)-29,y(i)-29)
  p.globalAlpha=active?1:.65
  p.fillStyle=active?color:'#141125';p.strokeStyle='#24132a';p.lineWidth=3
  p.beginPath();p.arc(0,0,17,0,Math.PI*2);p.fill();p.stroke()
  p.font='bold 24px sans-serif';p.textAlign='center';p.textBaseline='middle'
  p.fillStyle=active?'#141125':color;p.fillText(text,0,1);p.restore()
 }
 p.restore()
}
export function frameDiamond(p:CanvasRenderingContext2D,x:number,y:number,u:number,t:number){
  p.save();p.translate(x,y);p.scale(u/100,u/100)
  p.strokeStyle='#ffce54';p.shadowColor='#ffac20';p.shadowBlur=7+3*Math.sin(t/300)
  p.lineWidth=4;p.beginPath();p.roundRect(-45,-45,90,90,17);p.stroke()
  p.translate(32,29);p.shadowBlur=0
  p.beginPath();p.moveTo(0,-21);p.lineTo(16,0);p.lineTo(0,21);p.lineTo(-16,0);p.closePath()
  p.fillStyle='#7223eb';p.fill();p.stroke()
  p.fillStyle='#ffe5ff';p.beginPath();p.moveTo(0,-16);p.lineTo(0,5);p.lineTo(-11,0);p.fill()
 p.restore()
}
