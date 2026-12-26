// Foot and appendage tips as percentages of each atlas cell. Negative radii mark wings.
const tips=[
 [[5,61],[21,73],[56,84],[94,70]], [[6,55],[24,72],[67,82],[94,69]],
 [[5,61],[25,78],[55,88],[93,70]], [[6,67],[22,77],[52,87],[93,73]],
 [[5,65],[26,77],[57,85],[94,74]], [[6,60],[20,78],[54,92],[93,73]],
 [[6,60],[22,74],[58,86],[94,65]], [[6,62],[23,77],[56,87],[94,67]],
 [[6,58],[28,79],[67,86],[93,69]], [[5,60],[25,76],[56,88],[94,67]],
 [[7,68],[24,81],[56,86],[93,72]], [[7,61],[25,77],[56,87],[93,67]],
 [[5,60],[23,74],[57,87],[93,66]], [[6,62],[28,76],[55,86],[93,70]],
 [[6,61],[23,75],[55,86],[95,69]], [[7,65],[23,79],[57,87],[93,69]],
 [[6,65],[23,74],[55,87],[93,68]], [[18,68],[31,74],[45,79],[57,83],[79,77]],
 [[6,61],[22,77],[58,88],[93,66]], [[8,61],[25,75],[56,89],[93,72]],
 [[31,67],[45,69],[59,72],[78,67]], [], [[6,62],[22,77],[56,86],[93,68]],
 [[8,58],[23,71],[55,80],[76,79],[94,68]],
 [[8,62],[23,76],[52,83],[88,66]], [[9,69],[26,82],[47,89],[84,66]],
 [[21,81],[41,91],[70,74],[86,80]], [[15,79],[31,91],[61,75],[79,81]],
 [[19,77],[46,85],[60,74],[83,80]], [[5,79],[15,87],[37,92],[52,72],[81,88],[92,80]],
 [[7,24,-25],[91,25,-25],[21,81],[31,88],[44,91],[76,79],[87,86]], [[13,81],[34,91],[53,78],[66,86]]
]
// Centre of the footprint in the 416px atlas cell (including transparent margins).
const feet=[
 [46,70],[46,65],[48,71],[45,70],[47,71],[46,69],
 [46,70],[46,71],[48,69],[44,72],[47,73],[46,70],
 [46,70],[46,72],[47,69],[46,73],[45,73],[42,71],
 [47,69],[46,74],[52,69],[50,92],[46,67],[41,70],
 [43,70],[40,74],[53,80],[46,79],[51,78],[48,79],[53,81],[43,81]
]
export function placement(id,size,angle){
 const [x,y]=feet[id]
 const flip=id!==21&&Math.cos(angle)<0?-1:1
 // Keep tall bodies upright. Rotate about the feet on bends.
 const tilt=id===21?0:Math.max(-.48,Math.min(.48,Math.atan2(Math.sin(angle),Math.abs(Math.cos(angle)))-.53))*(id>=24?.32:.72)
 return {flip,tilt,left:-size*x/100,top:-size*y/100}
}
export const pad=24
export const steps=16
export function cadence(speed,boss){
 return speed>0?Math.min(4,Math.sqrt(speed)*(boss?.93:1.12)):0
}
// Enclosed pockets of the original white matte, sampled on a 310px proof.
// Seed only the gaps between limbs so crystal highlights stay intact.
const gaps={
 25:[[196,99],[221,113],[231,125],[116,143],[244,160],[124,165],[144,176],[264,189]],
 29:[[238,101],[228,133],[139,134],[208,191]],
 30:[[216,77],[213,86],[158,89],[208,95],[156,155],[174,153]],
 31:[[91,174],[118,164],[101,169]]
}
function clearGaps(source,n,id){
 for(const [x,y] of gaps[id]??[]){
  const queue=[(pad+Math.floor(y*416/310))*n+pad+Math.floor(x*416/310)]
  while(queue.length){
   const i=queue.pop(),v=source[i]
   if(Math.min(v&255,v>>>8&255,v>>>16&255)<218)continue
   source[i]=0
   queue.push(i-1,i+1,i-n,i+n)
  }
 }
}
export function rig(img,id){
 const w=416,n=w+2*pad, canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const g=canvas.getContext('2d',{willReadFrequently:true})
 g.drawImage(img,id%4*w,Math.floor(id%8/4)*w,w,w,pad,pad,w,w)
 const raw=g.getImageData(0,0,n,n),source=new Uint32Array(raw.data.buffer)
 clearGaps(source,n,id)
 // Swing the distal joints in opposing groups. The foot lifts on its forward
 // stroke only. A padded frame keeps toes intact at maximum extension.
 const weights=new Float32Array(n*n),owner=new Uint8Array(n*n)
 const segments=[]
 tips[id].forEach(([x,y,r=18],index)=>{
  const radius=Math.abs(r)*w/100,cx=pad+x*w/100,cy=pad+y*w/100
  const points=[]
  for(let v=Math.max(0,Math.floor(cy-radius));v<Math.min(n,cy+radius);v++)
   for(let u=Math.max(0,Math.floor(cx-radius));u<Math.min(n,cx+radius);u++){
    const d=Math.hypot(u-cx,v-cy)/radius
    if(d>=1)continue
    const t=Math.min(1,(1-d)*1.32)
    const weight=t*t*(3-2*t),i=v*n+u
    if(weight>weights[i]){weights[i]=weight;owner[i]=index;points.push(i)}
   }
  segments.push({index,points,wing:r<0,side:index%2?-1:1})
 })
 const frames=[]
 for(let f=0;f<(id===21?1:steps);f++){
  const phase=f*2*Math.PI/steps,out=g.createImageData(n,n),pixels=new Uint32Array(out.data.buffer)
  pixels.set(source)
  for(const {index,points,wing,side} of segments){
   const swing=side*Math.sin(phase)
   const dx=wing?5*swing:20*swing
   const dy=wing?12*Math.cos(phase):8*swing-15*Math.max(0,side*Math.cos(phase))
   for(const i of points){
    if(owner[i]!==index)continue
    const k=weights[i]
    const u=i%n-Math.round(dx*k),v=Math.floor(i/n)-Math.round(dy*k)
    pixels[i]=u<0||u>=n?0:source[v*n+u]??0
   }
  }
  const frame=document.createElement('canvas')
  frame.width=frame.height=n
  frame.getContext('2d').putImageData(out,0,0)
  frames.push(frame)
 }
 return frames
}

// Project the current silhouette onto the road, compressed around the feet.
export function groundShadow(frame,id){
 const c=document.createElement('canvas')
 c.width=c.height=128
 const g=c.getContext('2d'),y=(pad+416*feet[id][1]/100)*128/frame.height
 g.drawImage(frame,0,y*.68,128,128*.32)
 g.globalCompositeOperation='source-in'
 g.fillStyle='rgba(25,12,24,.4)'
 g.fillRect(0,0,128,128)
 return c
}
export const kinds=['Импульс','Барьер','Вспышка','Регенерация','Кислота']
export function drawFx(g,v,p,sz){
 if(p<0||p>=1||!v.intensity)return
 g.save()
 g.globalAlpha=Math.sin(Math.PI*Math.sqrt(p))*v.intensity/100
 const r=sz*v.radius/200
 g.fillStyle=g.strokeStyle=g.shadowColor=v.color
 g.shadowBlur=8;g.lineWidth=Math.max(1.2,r*.035)
 const circle=(x,y,r,fill)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);fill?g.fill():g.stroke()}
 if(v.kind===0||v.kind===1){
  circle(0,0,r*(v.kind===1?1:.35+p),false)
  if(v.kind===1){g.globalAlpha*=.25;circle(0,0,r,true)}
 }
 for(let j=0;j<20;j++){
  const a=j*2.4,D=r*(.3+.11*(j%6)),t=(p+j*.13)%1
  let x=Math.cos(a)*D,y=Math.sin(a)*D
  if(v.kind===2){x*=p*1.7;y*=p*1.7}
  if(v.kind===3)y=r*(.54-t*1.5)
  if(v.kind===4)y=r*(t*t-.15)
  if(v.kind===0||v.kind===1){x=Math.cos(a+p)*r*(v.kind===1?1:.35+p);y=Math.sin(a+p)*r*(v.kind===1?1:.35+p)}
  circle(x,y,Math.max(1,r*(.012+.009*(j%4))),true)
 }
 g.restore()
}
