// Visual interpolation only; authoritative locations still come from the 100 ms game step.
type Track={x:number,y:number,fromX:number,fromY:number,at:number,tick:number}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function point(v:Track,ms:number){
 const p=Math.max(0,Math.min(1,(ms-v.at)/100))
 return {x:mix(v.fromX,v.x,p),y:mix(v.fromY,v.y,p)}
}
export function actorMotion(){
 const tracks=new Map<string,Track>(),seen=new Set<string>()
 return {
  begin(){seen.clear()},
  position(id:string,x:number,y:number,tick:number,ms:number,snap=false){
   seen.add(id)
   let v=tracks.get(id)
   if(!v||snap||tick-v.tick>1||Math.hypot(x-v.x,y-v.y)>12){
    v={x,y,fromX:x,fromY:y,at:ms,tick};tracks.set(id,v)
   }else if(v.x!==x||v.y!==y){
    const old=point(v,ms)
    v={x,y,fromX:old.x,fromY:old.y,at:ms,tick};tracks.set(id,v)
   }else v.tick=tick
   return point(v,ms)
  },
  end(){for(const id of tracks.keys())if(!seen.has(id))tracks.delete(id)},
  reset(){tracks.clear();seen.clear()}
 }
}
