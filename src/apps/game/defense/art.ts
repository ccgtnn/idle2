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
   // Clear white pockets inside the coils and crossbow as well as the outer matte.
   if(rows===2&&cols===3&&[0,2,3,5].includes(i)){
    for(let n=0;n<w*h;n++){
     const x=n%w,y=Math.floor(n/w),j=4*n
     if((y>h*.72||(i===0&&x>w*.59&&y>h*.48))&&Math.min(a[j],a[j+1],a[j+2])>250&&n%7===0)stack.push(n)
    }
   }
   while(stack.length){
    const n=stack.pop()!,j=n*4
    if(!a[j+3]||Math.min(a[j],a[j+1],a[j+2])<234)continue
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
export const art=(cast?:string)=>Promise.all([image(swarm),cast?split(cast,3,2):Promise.resolve([] as string[])])
