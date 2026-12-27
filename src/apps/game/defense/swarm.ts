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
// Keep transient draw data out of Vue. The atlas is decoded once, and colour
// variants are made once per species/status instead of filtering each target.
export function swarmLayer(sheet:HTMLImageElement){
 const cell=sheet.naturalHeight/7
 const strips=new Map<string,HTMLCanvasElement>()
 const previous=new WeakMap<Bug,{x:number,y:number}>()
 const hits=new Set<number>()
 const fallen=deaths(sheet)
 function strip(k:number,color:string){
  const key=k+color
  let row=strips.get(key)
  if(!row){
   row=document.createElement('canvas')
   row.width=16*cell;row.height=cell
   const ctx=row.getContext('2d')!
   ctx.drawImage(sheet,0,k*cell,row.width,cell,0,0,row.width,cell)
   ctx.globalCompositeOperation='source-atop'
   ctx.fillStyle=color
   ctx.fillRect(0,0,row.width,cell)
   strips.set(key,row)
  }
  return row
 }
 const icons=widths.map((_,k)=>{
  const c=document.createElement('canvas')
  c.width=c.height=80
  c.getContext('2d')!.drawImage(sheet,0,k*cell,cell,cell,0,0,80,80)
  return c.toDataURL('image/webp',.9)
 })
 function beforeStep(enemies:Bug[]){
  for(const e of enemies){
   let p=previous.get(e)
   if(!p){p={x:e.x,y:e.y};previous.set(e,p)}
   p.x=e.x;p.y=e.y
  }
 }
 function afterStep(before:Bug[],fx:Battle['fx']){
  hits.clear()
  for(const f of fx)if(f.ticks>7&&!f.kill)hits.add(f.id)
  for(const e of before)if(e.hp<=0)fallen.add(e)
 }
 function draw(g:CanvasRenderingContext2D,dt:number,b:Battle,fraction:number){
  fallen.draw(g,dt)
  for(const e of b.enemies){
   const p=previous.get(e)??e
   const x=p.x+(e.x-p.x)*fraction,y=p.y+(e.y-p.y)*fraction
   const kind=e.elite??e.k
   const {size:base,flip,tilt,offset}=layout(kind,e.angle)
   const size=e.elite?base*1.55:base
   const frame=Math.floor(e.d/(e.brood?2.6:2.8))%16
   const color=hits.has(e.id)?'#ff644d80':e.slow?'#5ceeff55':e.stop?'#ffbe5270':e.brood?.rage?'#fa382d66':''
   g.save()
   g.translate(x,y)
   g.fillStyle='#250f263d'
   g.beginPath();g.ellipse(0,0,size*.32,size*.105,0,0,Math.PI*2);g.fill()
   if(e.brood&&e.brood.clock>=(e.brood.rage?48:78)){
    g.strokeStyle=e.brood.rage?'#ff6244':'#e78aff'
    g.lineWidth=4;g.beginPath();g.ellipse(0,0,size*.52,size*.21,0,0,Math.PI*2);g.stroke()
   }
   if(!e.brood&&e.hp<e.max){
    g.fillStyle='#331326';g.fillRect(-size*.5,-size*.67,size,10)
    g.fillStyle='#ff594e';g.fillRect(-size*.5,-size*.67,size*e.hp/e.max,7)
   }
   g.scale(flip,1);g.rotate(tilt)
   g.drawImage(color?strip(kind,color):sheet,frame*cell,color?0:kind*cell,cell,cell,-size/2,-size*(.5+offset),size,size)
   g.restore()
  }
 }
 return {icons,beforeStep,afterStep,draw,reset(){hits.clear();fallen.reset()}}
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
   const e=active[i],{x,y,angle}=e.bug,k=e.bug.elite??e.bug.k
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
