import type {Gem} from './index'
export const colors=['#ff5968','#48afff','#51ffb1','#ffbe36','#ca78ff','#30effa']
// Atlas order matches the six gameplay kinds. Use the optical centres of the artwork.
const frames=[
 [276,280,390],[768,279,398],[1258,286,385],
 [276,747,387],[768,747,397],[1258,747,392]
]
export function sprites(sheet:HTMLImageElement){
 return frames.map(([cx,cy,span])=>{
  const image=new OffscreenCanvas(192,192),p=image.getContext('2d')!
  p.imageSmoothingQuality='high'
  p.drawImage(sheet,cx-span/2,cy-span/2,span,span,0,0,192,192)
  // Key out the dark backdrop once, before the first frame.
  const pixels=p.getImageData(0,0,192,192),rgba=pixels.data
  for(let i=0;i<rgba.length;i+=4){
   const peak=Math.max(rgba[i],rgba[i+1],rgba[i+2])
   rgba[i+3]=(peak-14)*8
  }
  p.putImageData(pixels,0,0)
  return image
 })
}
export function jewel(p:CanvasRenderingContext2D,art:OffscreenCanvas[],g:Gem,x:number,y:number,size:number,t:number){
 p.save();p.translate(x,y);p.scale(size/100,size/100)
 if(g.power){
  p.shadowBlur=18;p.shadowColor=colors[g.kind]
  p.strokeStyle='#fff7b1';p.lineWidth=3
  p.beginPath();p.arc(0,0,49,t/360,t/360+5.3);p.stroke()
 }
 p.drawImage(art[g.kind],-47,-47,94,94)
 if(g.power){
  p.fillStyle='#120d2f';p.strokeStyle='#ffda85';p.lineWidth=2
  p.beginPath();p.arc(27,26,19,0,7);p.fill();p.stroke()
  p.font='bold 28px sans-serif';p.textAlign='center';p.fillStyle='#fff9bb'
  p.fillText(({row:'↔',column:'↕',nova:'✦',blast:'✹',cross:'✚'})[g.power],27,35)
 }
 const u=(t+g.id*743)%4900
 if(u<520||g.power){
  p.globalAlpha*=g.power?.85:Math.sin(u/520*Math.PI)
  p.translate(-17,-24);p.rotate(t/640);p.fillStyle='white'
  p.fill(new Path2D('M-12 0L-2 -2 0 -16 2 -2 12 0 2 2 0 16 -2 2Z'))
 }
 p.restore()
}
