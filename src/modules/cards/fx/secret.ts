import {burst,clamp,colors,ease,envelope,glow,out,ring,star,tau,type Point,type Scene} from './light'

/** Arming never paints the secret's identity (for either side). */
export function secretArmed(s:Scene,p:Point,t:number){
 const {g}=s,{x,y,r}=p
 const fade=envelope(t,.12,.47),u=out(t*2)
 glow(s,'violet',x,y,r*1.85,fade*.68)
 g.save();g.globalAlpha*=fade
 ring(g,x,y,r*(1.1+.13*u),'#e8c8ff',1.7)
 for(let i=0;i<6;i++){
  const a=i*tau/6+t*.75
  star(g,x+Math.cos(a)*r*1.13,y+Math.sin(a)*r*1.13,r*.095,'#f2dfff')
 }
 g.restore()
}
/** Revealed photo floats briefly into the otherwise empty border of the arena.
 *  No DOM animations, no canvas creation, no per-frame image decoding. */
export function secretReveal(s:Scene,p:Point,t:number,name:string,img:HTMLImageElement|undefined,direction:number){
 const {g}=s,{x,y,r}=p
 const u=out(t*3.5),alpha=envelope(t,.1,.29)
 const cy=y+direction*r*(1.32+1.08*u),w=r*1.45,h=w*1.5
 glow(s,'violet',x,y,r*2.2,alpha*.8)
 glow(s,'gold',x,cy,r*1.7,alpha*.65)
 g.save();g.translate(x,cy);g.globalAlpha*=alpha
 const scale=.65+.35*u
 g.scale(scale,scale)
 g.beginPath();g.roundRect(-w/2,-h/2,w,h,Math.max(4,r*.12))
 g.fillStyle='#18142b';g.fill();g.lineWidth=2;g.strokeStyle='#f5d8ff';g.stroke()
 g.save();g.clip()
 if(img?.complete&&img.naturalWidth)g.drawImage(img,-w/2,-h/2,w,h)
 g.restore()
 // The revealed art and its real name are readable while the secret resolves.
 const font=Math.max(10,Math.min(14,r*.34))
 g.font='bold '+font+'px system-ui';g.textAlign='center';g.textBaseline='middle'
 const width=Math.min(r*4.7,g.measureText(name).width+18)
 g.beginPath();g.roundRect(-width/2,h/2-8,width,font+12,5);g.fillStyle='#130c24ee';g.fill()
 g.strokeStyle='#c899e5';g.lineWidth=1;g.stroke()
 g.fillStyle=colors.violet[2];g.fillText(name,0,h/2-2+font*.5,width-8)
 g.restore()
 burst(s,p,clamp(t*1.16),'violet','spark',22)
}
