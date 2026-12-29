import {sprite,type Atlases} from './canvas-sprites'
type Style={icon?:number,bar?:number,alarm?:boolean,food?:boolean}
export function fieldLabel(ctx:CanvasRenderingContext2D,atlas:Atlases,x:number,y:number,w:number,text:string,style:Style={}){
 const font=Math.max(10,Math.min(16,w*.03)),pad=Math.max(3,w*.012)
 ctx.font='bold '+font+'px system-ui'
 ctx.textBaseline='middle';ctx.textAlign='left'
 const icon=style.icon===undefined?0:font*1.24
 const tw=ctx.measureText(text).width
 const bw=Math.max(font*1.15,tw+icon+(text&&icon?2:0)+pad*2)
 const bh=font*1.47+(style.bar===undefined?0:2)
 const left=x-bw/2,top=y-bh/2
 ctx.fillStyle=style.alarm?'#a13726':'#123f3a'
 ctx.strokeStyle=style.alarm?'#f2b07b':'#efbd60'
 ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(left,top,bw,bh,bh*.42);ctx.fill();ctx.stroke()
 if(style.icon!==undefined)sprite(ctx,atlas,style.icon,left+pad+icon*.5,y,icon)
 if(text){ctx.fillStyle='#fff4cf';ctx.fillText(text,left+pad+icon+(icon?2:0),y)}
 if(style.bar!==undefined){
  ctx.fillStyle='#96ed6b';ctx.fillRect(left+pad,top+bh-3,(bw-pad*2)*Math.max(0,Math.min(1,style.bar)),2)
 }
}
export function heart(ctx:CanvasRenderingContext2D,x:number,y:number,w:number){
 ctx.font='bold '+Math.max(13,w*.044)+'px system-ui'
 ctx.fillStyle='#ff614f';ctx.strokeStyle='#72211d';ctx.lineWidth=.7
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText('♥',x,y);ctx.fillText('♥',x,y)
}
