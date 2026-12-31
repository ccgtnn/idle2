export function boardInput(canvas:()=>HTMLCanvasElement,unit:()=>number,x:(i:number)=>number,y:(i:number)=>number,
 N:()=>number,disabled:()=>boolean,reset:()=>void,move:(a:number,b:number,dx?:number,dy?:number)=>void){
 const input={selected:-1,drag:undefined as {id:number,i:number,x:number,y:number,dx:number,dy:number}|undefined}
function point(e:PointerEvent){
 const r=canvas().getBoundingClientRect()
 return [(e.clientX-r.left)*700/r.width,(e.clientY-r.top)*700/r.height]
}
function down(e:PointerEvent){
 if(disabled()||input.drag)return
 const [px,py]=point(e),i=Math.floor(px/unit())+N()*Math.floor(py/unit())
 if(px<0||py<0||px>=700||py>=700)return
 reset()
 if(input.selected>=0&&Math.abs(x(i)-x(input.selected))+Math.abs(y(i)-y(input.selected))<unit()*1.1&&i!==input.selected){
  void move(input.selected,i);return
 }
 canvas().setPointerCapture(e.pointerId)
 input.selected=i;input.drag={id:e.pointerId,i,x:px,y:py,dx:0,dy:0}
}
function swipe(e:PointerEvent){
 if(!input.drag||input.drag.id!==e.pointerId)return
 const [px,py]=point(e),a=input.drag.i,dx=px-input.drag.x,dy=py-input.drag.y
 const horizontal=Math.abs(dx)>Math.abs(dy)
 const b=a+(horizontal?Math.sign(dx):Math.sign(dy)*N())
 if(b<0||b>=N()*N()||Math.abs(x(a)-x(b))>unit()*1.1)return
 input.drag.dx=horizontal?dx:0;input.drag.dy=horizontal?0:dy
 if(Math.max(Math.abs(dx),Math.abs(dy))>unit()*.34)
  void move(a,b,Math.sign(input.drag.dx)*unit()*.34,Math.sign(input.drag.dy)*unit()*.34)
}
 return {input,down,swipe}
}
