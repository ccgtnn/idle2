import type {Point} from './forage'

// Sloped edges around the bakery, dairy, mill and trap leave a continuous path north/south.
export function lane(y:number){
 const left=Math.max(12,32-Math.max(0,y-44)*2,29-Math.max(0,Math.abs(y-59)-6)*2)
 const right=Math.min(89,71+Math.max(0,y-43)*2,74+Math.max(0,Math.abs(y-69)-6)*2)
 return {left,right}
}
export function keepOnPath(p:Point){
 p.y=Math.max(27,Math.min(76,p.y))
 const {left,right}=lane(p.y)
 p.x=Math.max(left,Math.min(right,p.x))
}
export function reachable(x:number,y:number){
 const p={x,y}
 keepOnPath(p)
 return Math.hypot(p.x-x,(p.y-y)*1.8)<7.4
}

// Land beside the producer, favouring empty grass without covering another pickup.
export function landing(a:Point & {dir:number},herd:Point[],drops:Point[]){
 let best:Point=a,score=-1
 for(const [dx,dy] of [[-14*a.dir,2],[14*a.dir,2],[0,-8],[0,8],[-11,-6],[11,-6],[-11,6],[11,6]]){
  const p={x:a.x+dx,y:a.y+dy}
  keepOnPath(p)
  let room=14
  for(const other of herd)room=Math.min(room,Math.hypot(p.x-other.x,(p.y-other.y)*1.8))
  for(const other of drops)room=Math.min(room,Math.hypot(p.x-other.x,(p.y-other.y)*1.8))
  if(room>score){best=p;score=room}
  if(room===14)break
 }
 return best
}
