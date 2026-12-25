// Coordinates in CSS pixels, relative to the full-screen effects layer.
export type Point={x:number,y:number}
export type Flight={start:Point,bend:Point,end:Point,delay:number}
export const arrival=415
export function fan(sources:Point[],target:Point,width:number):Flight[]{
 return sources.map((start,i)=>{
  const lane=sources.length===1?0:i/(sources.length-1)*2-1
  const end={x:target.x+lane*10,y:target.y+Math.abs(lane)*5}
  const spread=width*(lane*.31+.065)
  const bend={
   x:Math.min(width-12,Math.max(12,(start.x+end.x)*.5+spread)),
   y:start.y-(start.y-end.y)*.22
  }
  return {start,bend,end,delay:Math.min(i,5)*14}
 })
}
export function point(path:Flight,ms:number):Point{
 const {start,bend,end,delay}=path
 const t=Math.max(0,Math.min(1,(ms-delay)/(arrival-delay)))
 const f=t*(.56+.44*t),u=1-f
 return {x:u*u*start.x+2*u*f*bend.x+f*f*end.x,y:u*u*start.y+2*u*f*bend.y+f*f*end.y}
}
