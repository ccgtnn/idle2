import {breedForIcon,breeds,baseBreedIcon,type Breed} from './breed-catalog'
import {iconCell} from './icon-sheet'
export type Atlases=Record<string,HTMLImageElement>
type Cell={cols:number,rows:number,x:number,y:number}
export function atlasCell(ctx:CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D,image:HTMLImageElement,at:Cell,x:number,y:number,size:number){
 const w=image.naturalWidth/at.cols,h=image.naturalHeight/at.rows
 ctx.drawImage(image,at.x*w,at.y*h,w,h,x-size/2,y-size/2,size,size)
}
export function sprite(ctx:CanvasRenderingContext2D,atlas:Atlases,n:number,x:number,y:number,size:number,dir=1,angle=0){
 const breed=breedForIcon(n)
 if(breed){
  breedSprite(ctx,atlas,baseBreedIcon(n),breed,x,y,size,dir,angle)
  return
 }
 if(n===90){
  sprite(ctx,atlas,9,x-size*.18,y-size*.04,size*.84,1,-.21)
  sprite(ctx,atlas,9,x+size*.2,y+size*.09,size*.84,1,.16)
  return
 }
 const at=iconCell(n),image=atlas[at.name]
 if(!image)return
 if(dir===1&&!angle)atlasCell(ctx,image,at,x,y,size)
 else{
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(dir,1)
  atlasCell(ctx,image,at,0,0,size);ctx.restore()
 }
}
export function beastSprite(ctx:CanvasRenderingContext2D,atlas:Atlases,kind:'fox'|'bear',frame:number,x:number,y:number,size:number,rotate=0){
 const f=(kind==='bear'?8:0)+frame%8
 ctx.save();ctx.translate(x,y);ctx.rotate(rotate);ctx.scale(-1,1)
 atlasCell(ctx,atlas.stride,{cols:4,rows:4,x:f%4,y:Math.floor(f/4)},0,0,size)
 ctx.restore()
}
export function ellipse(ctx:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string){
 ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()
}
export function groundShadow(ctx:CanvasRenderingContext2D,x:number,y:number,size:number){
 ellipse(ctx,x,y+size*.36,size*.31,size*.065,'#39530a54')
 ellipse(ctx,x,y+size*.36,size*.22,size*.045,'#35450a45')
}

// A small flat crest; no filters or offscreen canvas per animal.
export function crest(ctx:CanvasRenderingContext2D,x:number,y:number,size:number,color:string,dir=1){
 ctx.save();ctx.translate(x+dir*size*.22,y+size*.22);ctx.rotate(Math.PI/4)
 const r=size*.075
 ctx.fillStyle=color;ctx.strokeStyle='#fff2bd';ctx.lineWidth=Math.max(1,size*.025)
 ctx.beginPath();ctx.roundRect(-r,-r,2*r,2*r,r*.35);ctx.fill();ctx.stroke();ctx.restore()
}

// At most 32 small, immutable colored frames per atlas image. Never apply a
// hue filter to the live field. Fall back to original art + crest on older browsers.
const paletteCache=new WeakMap<HTMLImageElement,Map<string,OffscreenCanvas|null>>()
function coloredFrame(atlas:Atlases,n:number,breed:Breed){
 const at=iconCell(n),image=atlas[at.name]
 if(!image||typeof OffscreenCanvas==='undefined')return null
 let cache=paletteCache.get(image)
 if(!cache){cache=new Map();paletteCache.set(image,cache)}
 const key=breed+':'+n
 if(cache.has(key))return cache.get(key)??null
 if(cache.size>=32)return null
 let tile:OffscreenCanvas|null=null
 try{
  const buffer=new OffscreenCanvas(128,128),ctx=buffer.getContext('2d')
  if(ctx&&'filter' in ctx){
   ctx.filter=breeds[breed].tone
   if(ctx.filter!=='none'){atlasCell(ctx,image,at,64,64,128);tile=buffer}
  }
 }catch{/* Original sprite is always available. */}
 cache.set(key,tile)
 return tile
}
export function breedSprite(ctx:CanvasRenderingContext2D,atlas:Atlases,n:number,breed:Breed,x:number,y:number,size:number,dir=1,angle=0){
 const tile=coloredFrame(atlas,n,breed)
 if(tile){
  if(dir===1&&!angle)ctx.drawImage(tile,x-size/2,y-size/2,size,size)
  else{ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(dir,1);ctx.drawImage(tile,-size/2,-size/2,size,size);ctx.restore()}
 }else sprite(ctx,atlas,n,x,y,size,dir,angle)
 crest(ctx,x,y,size,breeds[breed].color,dir)
}
