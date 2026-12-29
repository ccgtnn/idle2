// Reuse the exact CSS asset URLs, including inlined/offline data URLs.
// No duplicate sprite payload or fetch for a second representation of the art.
const decoded=new Map<string,Promise<HTMLImageElement>>()
function imageFor(src:string){
 let entry=decoded.get(src)
 if(!entry){
  entry=new Promise<HTMLImageElement>((resolve,reject)=>{
   const image=new Image()
   image.onload=()=>resolve(image)
   image.onerror=()=>reject(Error('Cannot decode sprite atlas'))
   image.src=src
  })
  decoded.set(src,entry)
  void entry.catch(()=>{if(decoded.get(src)===entry)decoded.delete(src)})
 }
 return entry
}
export async function cssAtlases(root:HTMLElement,names:readonly string[]){
 const probe=document.createElement('i')
 probe.style.display='none'
 probe.setAttribute('aria-hidden','true')
 root.append(probe)
 try{
  const pairs=names.map(name=>{
   probe.className=name
   const css=getComputedStyle(probe).backgroundImage
   const value=css.match(/^url\((?:"([^"]*)"|'([^']*)'|(.*))\)$/)
   const src=value?.[1]??value?.[2]??value?.[3]
   if(!src)throw Error('Missing sprite atlas: '+name)
   return imageFor(src).then(image=>[name,image] as const)
  })
  return Object.fromEntries(await Promise.all(pairs))
 }finally{probe.remove()}
}
