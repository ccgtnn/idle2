import {debris,fracture,reaction} from './reactions'
import type {Battle} from '../../../modules/defense'
type Bug=Battle['enemies'][number]
const widths=[88,82,116,134,104,121,190]
const feet=[.70,.65,.71,.70,.71,.69,.81]
const colors=['#b884ff','#ff704c','#80b8f7','#f7ac58','#a9ec61','#ef80c6','#cf77ff']
export function layout(k:number,angle:number){
 const boss=k===6,size=widths[k]*464/394,dx=Math.cos(angle)
 const incline=Math.atan2(Math.sin(angle),Math.abs(dx))-.53
 const tilt=Math.max(-.48,Math.min(.48,incline))*(boss?.32:.72)
 return {size,tilt,flip:dx<0?-1:1,offset:(feet[k]-.5)*416/464}
}
export function stride(e:Bug){
 const {size,flip,tilt,offset}=layout(e.k,e.angle)
 const frame=Math.floor(e.d/(e.brood?2.6:2.8))%16
 return {
  width:size/11.52+'%',backgroundPosition:frame*100/19+'% '+e.k*100/6+'%',
  '--pose':'scaleX('+flip+') rotate('+tilt+'rad) translateY('+(-100*offset)+'%)'
 }
}

// Only four folded poses per species are needed by the effects canvas.
export function deaths(sheet:HTMLImageElement){
 const cell=sheet.height/7
 const cache=new Map<number,HTMLCanvasElement>()
 const active:{bug:Bug,age:number}[]=[]
 function tile(k:number,fold:number){
  const key=k*4+fold
  let c=cache.get(key)
  if(!c){
   c=document.createElement('canvas')
   c.width=c.height=cell
   c.getContext('2d')!.drawImage(sheet,(15+fold)*cell,k*cell,cell,cell,0,0,cell,cell)
   cache.set(key,c)
  }
  return c
 }
 function add(bug:Bug){
  if(active.length>=6)active.shift()
  active.push({bug,age:0})
 }
 function draw(g:CanvasRenderingContext2D,dt:number){
  for(let i=active.length-1;i>=0;i--){
   const e=active[i],{x,y,k,angle}=e.bug
   const t=e.age/1000
   e.age+=dt
   if(t>=.72){active.splice(i,1);continue}
   const {size,flip,tilt,offset}=layout(k,angle)
   const pose=reaction('death',t*1.65)!
   const image=tile(k,Math.max(1,pose.fold))
   g.save()
   g.translate(x,y);g.scale(flip,1);g.rotate(tilt);g.scale(size,size)
   g.translate(0,-offset+.014*pose.fold)
   if(pose.burst){
    fracture(g,image,1,pose.burst,k===6?11:6)
    debris(g,pose,colors[k],k===6,k===6?14:6)
   }else g.drawImage(image,-.5,-.5,1,1)
   g.restore()
  }
 }
 return {add,draw,reset(){active.length=0}}
}
