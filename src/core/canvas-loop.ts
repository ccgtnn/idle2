// Browser-side decorative rendering, independent of game ticks and save state.
export function canvasBufferSize(width:number,height:number,budget=200_000,density=1){
 if(width<=0||height<=0)return {width:0,height:0}
 const scale=Math.min(density,Math.sqrt(budget/(width*height)))
 return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))}
}
type Draw=(ctx:CanvasRenderingContext2D,width:number,height:number,elapsedMs:number,reducedMotion:boolean)=>void
type Options={budget?:number,density?:number,frameMs?:number,essential?:boolean,onError?:()=>void}
export function canvasLoop(canvas:HTMLCanvasElement,draw:Draw,initiallyPaused=false,options:Options={}){
 let ctx:CanvasRenderingContext2D|null=null
 let width=0,height=0,elapsed=0,raf=0,last:number|null=null,paintAt=-Infinity
 let paused=initiallyPaused,disposed=false,unavailable=false
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
 const visible=()=>!disposed&&!unavailable&&(!motion.matches||options.essential)&&!document.hidden&&width>0&&height>0
 function paint(){
  if(!visible())return
  if(!ctx){
   try{ctx=canvas.getContext('2d',{alpha:true,desynchronized:true})}catch{}
   if(!ctx){unavailable=true;options.onError?.();return}
  }
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
  ctx.clearRect(0,0,width,height)
  draw(ctx,width,height,elapsed,motion.matches)
 }
 function frame(now:number){
  raf=0
  if(paused||!visible())return
  if(last!==null)elapsed+=Math.min(100,now-last)
  last=now
  // Bounded render rate, no catch-up renders after a stall.
  if(now-paintAt>=(motion.matches&&options.essential?99:options.frameMs??49)){paintAt=now;paint()}
  sync()
 }
 function stop(){
  if(raf)cancelAnimationFrame(raf)
  raf=0;last=null;paintAt=-Infinity
 }
 function sync(){
  if(paused||!visible()){stop();return}
  if(!raf)raf=requestAnimationFrame(frame)
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w!==width||h!==height){
   width=w;height=h
   const size=canvasBufferSize(w,h,options.budget,options.density)
   canvas.width=size.width;canvas.height=size.height
   paint()
  }
  sync()
 }
 function visibility(){
  if((!motion.matches||options.essential)&&!document.hidden){resize();if(paused)paint()}
  else stop()
 }
 const observer=new ResizeObserver(resize)
 observer.observe(canvas)
 motion.addEventListener('change',visibility)
 document.addEventListener('visibilitychange',visibility)
 resize()
 return {
  setPaused(value:boolean){paused=value;sync()},
  refresh(){elapsed=0;paint();sync()},
  repaint(){paint();sync()},
  dispose(){
   disposed=true;stop();observer.disconnect()
   motion.removeEventListener('change',visibility)
   document.removeEventListener('visibilitychange',visibility)
   canvas.width=0;canvas.height=0;ctx=null
  }
 }
}
