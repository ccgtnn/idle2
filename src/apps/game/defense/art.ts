import swarm from './swarm.webp'
async function image(src:string){
 const img=new Image()
 img.src=src
 await img.decode()
 return img
}
// Decode the supplied white-backed atlases once. Preserve enclosed costume whites.
async function split(src:string,cols:number,rows:number){
 const img=await image(src),w=Math.floor(img.width/cols),h=Math.floor(img.height/rows)
 return Array.from({length:cols*rows},(_,i)=>{
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const ctx=c.getContext('2d')!
  ctx.drawImage(img,-(i%cols)*w,-Math.floor(i/cols)*h)
  const data=ctx.getImageData(0,0,w,h),a=data.data
  if(cols>1){
   const stack=[0]
   // Enclosed background between legs and antennae in the 682px swarm cells.
   if(src===swarm){
    const gaps=[[],[[371,230]],[],[],[[514,363],[303,413]],[[276,399]]]
    for(const [x,y] of gaps[i])stack.push(y*w+x)
   }
   // Clear white pockets inside the coils and crossbow as well as the outer matte.
   if(rows===2&&cols===3&&src!==swarm&&[0,2,3,5].includes(i)){
    for(let n=0;n<w*h;n++){
     const x=n%w,y=Math.floor(n/w),j=4*n
     if((y>h*.72||(i===0&&x>w*.59&&y>h*.48))&&Math.min(a[j],a[j+1],a[j+2])>250&&n%7===0)stack.push(n)
    }
   }
   while(stack.length){
    const n=stack.pop()!,j=n*4
    if(!a[j+3]||Math.min(a[j],a[j+1],a[j+2])<(src===swarm?185:234))continue
    a[j+3]=0
    stack.push(n-1,n+1,n-w,n+w)
   }
  }
  let l=w,r=0,t=h,b=0
  for(let n=0;n<w*h;n++){
   if(a[4*n+3]<100)continue
   const x=n%w,y=Math.floor(n/w)
   if(cols===1&&(y<370||y>1780||x<90||x>1950))continue
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  ctx.putImageData(data,0,0)
  const out=document.createElement('canvas')
  out.width=cols===1?220:192
  out.height=Math.round(out.width*(b-t+1)/(r-l+1))
  const g=out.getContext('2d')!
  g.imageSmoothingQuality='high'
  g.drawImage(c,l,t,r-l+1,b-t+1,0,0,out.width,out.height)
  return out.toDataURL('image/webp',.92)
 })
}
export const art=(cast?:string)=>Promise.all([split(swarm,3,2),cast?split(cast,3,2):Promise.resolve([] as string[])])

// Articulated feet in trim-relative coordinates. The shell stays rigid.
// Each tuple is the upper joint, end of limb, and width of the distal segment.
const legs=[
 [[22,54,1,66,10],[34,63,17,86,11],[45,72,59,99,12],[81,60,99,71,10]],
 [[22,39,0,57,9],[39,57,21,86,10],[58,69,66,99,10],[83,56,99,76,11]],
 [[13,50,1,70,12],[27,66,18,91,15],[43,71,56,99,16],[86,55,99,77,13]],
 [[20,53,0,67,10],[30,66,16,89,11],[46,71,53,99,12],[80,58,99,73,10]],
 [[21,52,0,69,10],[35,65,23,87,10],[48,70,57,99,11],[80,53,99,77,10]],
 [[20,42,0,65,10],[32,59,15,85,10],[44,67,56,99,14],[84,50,99,73,12]]
]
export async function strides(sources:string[]){
 return Promise.all(sources.map(async(src,k)=>{
  const img=await image(src),w=img.width,h=img.height
  const sheet=document.createElement('canvas')
  sheet.width=w*8;sheet.height=h
  const ctx=sheet.getContext('2d')!
  for(let f=0;f<8;f++){
   ctx.save();ctx.translate(f*w,0)
   ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
   ctx.drawImage(img,0,0)
   legs[k].forEach(([a,b,c,d,r],i)=>{
    const x=a*w/100,y=b*h/100,dx=(c-a)*w/100,dy=(d-b)*h/100
    const path=new Path2D()
    path.moveTo(x,y);path.lineTo(x+dx,y+dy)
    ctx.save()
    ctx.lineWidth=r*w/100;ctx.lineCap='round'
    ctx.globalCompositeOperation='destination-out';ctx.stroke(path)
    ctx.restore()
    ctx.save()
    ctx.translate(x,y);ctx.rotate((i%2?1:-1)*Math.sin(f*Math.PI/4)*.145)
    ctx.translate(-x,-y)
    const mask=new Path2D()
    const angle=Math.atan2(dy,dx)
    const width=r*w/200+1
    mask.arc(x,y,width,angle+Math.PI/2,angle+Math.PI*1.5)
    mask.arc(x+dx,y+dy,width,angle-Math.PI/2,angle+Math.PI/2)
    mask.closePath();ctx.clip(mask);ctx.drawImage(img,0,0);ctx.restore()
   })
   ctx.restore()
  }
  return sheet.toDataURL('image/webp',.93)
 }))
}
