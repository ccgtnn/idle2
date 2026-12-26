export async function loadStrip(url:string,threshold=241){
 const src=new Image()
 src.src=url
 await src.decode()
 const cell=document.createElement('canvas'),sheet=document.createElement('canvas')
 cell.width=cell.height=512
 sheet.width=8*224;sheet.height=224
 const c=cell.getContext('2d',{willReadFrequently:true})!,out=sheet.getContext('2d')!
 out.imageSmoothingQuality='high'
 for(let i=0;i<8;i++){
  c.drawImage(src,(i%4)*512,Math.floor(i/4)*512,512,512,0,0,512,512)
  const data=c.getImageData(0,0,512,512),a=data.data
  // Only remove near-white neutral background. Keep pale blue and lilac wing panels.
  for(let j=0;j<a.length;j+=4){
   const white=Math.min(a[j],a[j+1],a[j+2])
   if(white>threshold)a[j+3]=(251-white)*255/(251-threshold)
  }
  c.putImageData(data,0,0)
  out.drawImage(cell,i*224,0,224,224)
 }
 return sheet.toDataURL('image/webp',.97)
}
