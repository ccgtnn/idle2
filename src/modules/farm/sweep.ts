import type {Point} from './forage'
import type {Farm} from './farm-state'

// Work in screen pixels. A fast drag may cross several products between two pointer events.
export function crossed(drops:Farm['drops'],a:Point,b:Point,width:number,height:number){
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy
 const hits:{id:number,t:number}[]=[]
 for(const d of drops){
  const x=d.x*width/100-a.x,y=d.y*height/100-a.y
  const t=len?Math.min(1,Math.max(0,(x*dx+y*dy)/len)):0
  if(Math.hypot(x-dx*t,y-dy*t)<=Math.max(22,width*.085))hits.push({id:d.id,t})
 }
 return hits.sort((u,v)=>u.t-v.t).map(h=>h.id)
}
// A small pointer wobble is a tap, not a product-collection stroke.
export const tapSlop=(pointerType:string)=>pointerType==='touch'?20:pointerType==='pen'?16:14
export function gesture(getFarm:()=>Farm,take:(id:number)=>void,sow:(x:number,y:number)=>void){
 let stroke:{pointer:number,box:DOMRect,origin:Point,last:Point,drop?:number,drag:boolean,slop:number}|undefined
 function begin(e:PointerEvent){
  if(!e.isPrimary||e.button!==0)return
  const field=e.currentTarget as HTMLElement,target=e.target as Element
  const drop=target.closest<HTMLElement>('[data-drop]')
  // Non-interactive artwork/overlays are part of the field. Never turn an actual UI click into a planting command.
  const control=target.closest('button,a,input,select,textarea,header,footer,article,.shade,[role="button"]')
  if(!drop&&control&&field.contains(control))return
  const box=field.getBoundingClientRect(),origin={x:e.clientX-box.left,y:e.clientY-box.top}
  field.setPointerCapture(e.pointerId)
  stroke={pointer:e.pointerId,box,origin,last:origin,drop:drop?Number(drop.dataset.drop):undefined,drag:false,slop:tapSlop(e.pointerType)}
 }
 function move(e:PointerEvent){
  const s=stroke
  if(!s||s.pointer!==e.pointerId)return
  const p={x:e.clientX-s.box.left,y:e.clientY-s.box.top}
  if(!s.drag&&Math.hypot(p.x-s.origin.x,p.y-s.origin.y)<s.slop)return
  s.drag=true
  for(const id of crossed(getFarm().drops,s.last,p,s.box.width,s.box.height))take(id)
  s.last=p
 }
 function end(e:PointerEvent){
  const s=stroke
  if(!s||s.pointer!==e.pointerId)return
  move(e)
  stroke=undefined
  if(s.drag)return
  if(s.drop===undefined)sow(100*s.origin.x/s.box.width,100*s.origin.y/s.box.height)
  else if(getFarm().drops.some(d=>d.id===s.drop))take(s.drop)
 }
 return {begin,move,end,cancel:()=>{stroke=undefined}}
}
