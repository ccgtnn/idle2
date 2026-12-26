// Foot and appendage tips as percentages of each atlas cell. Negative radii mark wings.
const tips=[
 [[5,61],[21,73],[56,84],[94,70]], [[6,55],[24,72],[67,82],[94,69]],
 [[5,61],[25,78],[55,88],[93,70]], [[6,67],[22,77],[52,87],[93,73]],
 [[5,65],[26,77],[57,85],[94,74]], [[6,60],[20,78],[54,92],[93,73]],
 [[6,60],[22,74],[58,86],[94,65]], [[6,62],[23,77],[56,87],[94,67]],
 [[6,58],[28,79],[67,86],[93,69]], [[5,60],[25,76],[56,88],[94,67]],
 [[7,68],[24,81],[56,86],[93,72]], [[7,61],[25,77],[56,87],[93,67]],
 [[5,60],[23,74],[57,87],[93,66]], [[6,62],[28,76],[55,86],[93,70]],
 [[6,61],[23,75],[55,86],[95,69]], [[6,61],[22,77],[57,87],[94,67]],
 [[6,65],[23,74],[55,87],[93,68]], [[18,68],[31,74],[45,79],[57,83],[79,77]],
 [[6,61],[22,77],[58,88],[93,66]], [[8,61],[25,75],[56,89],[93,72]],
 [[31,67],[45,69],[59,72],[78,67]], [], [[6,62],[22,77],[56,86],[93,68]],
 [[8,58],[23,71],[55,80],[76,79],[94,68]],
 [[6,67],[23,86],[42,91],[93,76]], [[6,71],[22,83],[46,89],[86,83],[94,68]],
 [[19,81],[42,91],[88,81],[6,46],[92,56]], [[10,80],[35,90],[78,85],[89,72]],
 [[11,81],[33,89],[65,78],[85,84]], [[6,83],[24,87],[52,92],[83,78],[94,81]],
 [[6,29,-26],[91,27,-24],[22,86],[42,92],[77,83],[86,86]], [[13,82],[34,90],[74,83],[91,73]]
]
export function rig(img,id){
 const w=416, canvas=document.createElement('canvas')
 canvas.width=canvas.height=w
 const g=canvas.getContext('2d',{willReadFrequently:true})
 g.drawImage(img,id%4*w,Math.floor(id%8/4)*w,w,w,0,0,w,w)
 const raw=g.getImageData(0,0,w,w),source=new Uint32Array(raw.data.buffer)
 const offsets=new Float32Array(w*w),lifts=new Float32Array(w*w)
 tips[id].forEach(([x,y,r=16],index)=>{
  const radius=Math.abs(r)*w/100,cx=x*w/100,cy=y*w/100
  for(let v=Math.max(0,Math.floor(cy-radius));v<Math.min(w,cy+radius);v++)
   for(let u=Math.max(0,Math.floor(cx-radius));u<Math.min(w,cx+radius);u++){
    const weight=Math.max(0,1-((v-cy)**2+(u-cx)**2)/radius**2)**2
    const i=v*w+u
    offsets[i]+=weight*(index%2?1:-1)*(r<0?4:9)
    lifts[i]+=weight*(r<0?10:index%2?6:-6)
   }
 })
 const frames=[]
 for(let f=0;f<(id===21?1:12);f++){
  const phase=f*Math.PI/6, out=g.createImageData(w,w),pixels=new Uint32Array(out.data.buffer)
  for(let j=0;j<pixels.length;j++){
   const x=j%w-Math.round(Math.sin(phase)*offsets[j])
   const y=Math.floor(j/w)+Math.round(Math.cos(phase)*lifts[j])
   if(x>=0&&x<w&&y>=0&&y<w)pixels[j]=source[y*w+x]
  }
  const frame=document.createElement('canvas')
  frame.width=frame.height=w
  frame.getContext('2d').putImageData(out,0,0)
  frames.push(frame)
 }
 return frames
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
