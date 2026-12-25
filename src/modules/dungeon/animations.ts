import type {Gem} from './index'
export function animations(motion:()=>boolean,cells:()=>Gem[],clock:()=>number,y:(i:number)=>number,unit:()=>number,
 draw:(g:Gem,i:number,t:number,dx?:number,dy?:number)=>void){
 let anim:((t:number)=>void)|undefined
function tween(ms:number,render:(f:number)=>void){
 return new Promise<void>(done=>{
  let start:number|undefined
  anim=t=>{
   start??=t
   const f=motion()?Math.min(1,(t-start)/ms):1
   render(f)
   if(f===1){anim=undefined;done()}
  }
 })
}
function hold(ms:number){
 return tween(ms,()=>cells().forEach((g,i)=>draw(g,i,clock())))
}
function fall(after:Gem[],from:number[],update?:()=>void){
 return tween(365,f=>{
  update?.()
  after.forEach((g,i)=>{
  const h=y(i)-y(from[i])
  const u=Math.min(1,f*(1.04+.28/(1+Math.abs(h)/unit()))),v=Math.min(1,u/.78)
  const bounce=u>.78?Math.sin((u-.78)/.22*Math.PI)*unit()*.075:0
  draw(g,i,clock(),0,-h*(1-v*v)-Math.sign(h)*bounce)
  })
 })
}
 return {tween,hold,fall,render(t:number){
  if(!anim)return false
  anim(t)
  return true
 }}
}
