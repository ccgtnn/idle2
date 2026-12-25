// The supplied sheet places one bust per 512px column, with a shared baseline.
export function portraits(sheet:HTMLImageElement, fungi=false){
 const tile=sheet.ownerDocument.createElement('canvas')
 const height=fungi?580:452
 tile.width=512;tile.height=height
 const ctx=tile.getContext('2d',{willReadFrequently:true})!
 return [0,1,2].map(column=>{
  const left=fungi?[0,493,990][column]:column*512
  const width=fungi?[493,497,546][column]:512
  ctx.clearRect(0,0,512,height)
  ctx.drawImage(sheet,left, fungi?210:285,width,height,0,0,512,height)
  const pixels=ctx.getImageData(0,0,512,height),rgba=pixels.data
  // Remove only the near-black matte connected to an edge. Keep interior shadows.
  const stack:number[]=[]
  function enqueue(k:number){
   const i=k*4
   if(rgba[i+3]===255&&Math.max(rgba[i],rgba[i+1],rgba[i+2])<=32){
    rgba[i+3]=0
    stack.push(k)
   }
  }
  for(let x=0;x<512;x++){enqueue(x);enqueue((height-1)*512+x)}
  for(let y=0;y<height;y++){enqueue(y*512);enqueue(y*512+511)}
  while(stack.length){
   const k=stack.pop()!
   if(k%512)enqueue(k-1)
   if(k%512<511)enqueue(k+1)
   if(k>=512)enqueue(k-512)
   if(k<(height-1)*512)enqueue(k+512)
  }
  ctx.putImageData(pixels,0,0)
  return tile.toDataURL('image/png')
 })
}
