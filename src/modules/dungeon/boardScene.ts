import {renderer} from './renderer'
import {animations} from './animations'
import {boardInput} from './boardInput'
import {companions} from './companions'
import {layout, helper} from './floors'
import {ornaments, frameDiamond} from './fieldArt'
import {ultimate, foes, alive, type Battle} from "./battle"
import {turn} from './turn'
import {board, hint, type Gem, type Wave} from './index'
import {stage} from './effects'
import {arrival} from './volley'
import {sprites, jewel} from './jewels'
import type {Board} from './index'
type Box<T>={value:T}
type Scene={
 canvas:Box<HTMLCanvasElement|undefined>,layer:Box<HTMLCanvasElement|undefined>,
 mode:Box<string>,busy:Box<boolean>,menu:Box<boolean>,active:Box<boolean>,ended:Box<boolean>,
 firstPick:Box<boolean>,motion:Box<boolean>,cinematic:Box<boolean>,cave:Box<boolean>,
 size:Box<number>,score:Box<number>,combo:Box<number>,moves:Box<number>,eventId:Box<number>,
 action:Box<string>,impact:Box<string>,message:Box<string>,fight:Box<Battle>,
 record:(f:Battle,b:Board)=>void,step:(time:number)=>void
}
export function boardScene(view:Scene){
const {canvas,layer,mode,busy,menu,active,ended,firstPick,motion,cinematic,cave,
 size,score,combo,moves,eventId,action,impact,message,fight,record,step}=view
let state=layout(0,43), cells=state.cells, art:ReturnType<typeof sprites>, ctx:CanvasRenderingContext2D
let clock=0,seed=42,guide:number[]=[]
let fx:Wave|undefined,burst=0,chain=0
const N=()=>state.n
const {background,obstacles,effects,illuminate,x,y,unit}=renderer(N)
let secondRim:number|undefined
let fallingRim:number|undefined
function draw(g:Gem,i:number,t:number,dx=0,dy=0,scale=1){
 jewel(ctx,art,g,x(i)+dx,y(i)+dy,unit()*scale,t)
 if(mode.value==='fight'&&fight.value.depths){
  const id=fallingRim??cells[fight.value.depths.rim]?.id
  if(g.id===id||g.id===(secondRim??cells[fight.value.depths.second??-1]?.id))frameDiamond(ctx,x(i)+dx,y(i)+dy,unit()*scale,motion.value?t:0)
 }
}
const {tween,hold,fall,render}=animations(()=>motion.value,()=>cells,()=>clock,y,unit,draw)
const {input,down,swipe}=boardInput(()=>canvas.value!,unit,x,y,N,
 ()=>firstPick.value||busy.value||menu.value||mode.value==='ready'||ended.value,
 ()=>{restartHint();message.value=''},move)
const wounds=(s:Battle)=>s.enemy+s.ward+(s.summoned||!foes[s.round].king?s.add:helper.hp)
let stones:number[]=[],chest=false
let visual:ReturnType<typeof stage>
let locked=false,lastFrame=0
function enemyHit(magic=false){
 if(!motion.value)return
 visual.strike(clock,magic)
 layer.value!.parentElement?.querySelector('.portrait')?.animate([
  {filter:'brightness(2.7)',translate:'0 0'},
  {filter:'brightness(1.4)',translate:'-7px -6px',rotate:'-6deg',offset:.23},
  {translate:'3px 1px',rotate:'2deg',offset:.62},
  {translate:'0 0',rotate:'0deg'}
 ],{duration:270,easing:'ease-out'})
}
function report(next:Battle){
 const old=fight.value
 fight.value=next
 const loss=wounds(old)-wounds(next)
 if(next.revived&&!old.revived)impact.value='Возрождение'
 else if(next.waves!==old.waves&&next.dodged)impact.value='Уклонение ×'+next.dodged
 else if(next.waves!==old.waves&&next.crits)impact.value='Крит −'+loss
 else if(loss>0)impact.value='−'+loss
 else if(next.strikes+next.addStrikes>old.strikes+old.addStrikes)impact.value=next.hp===old.hp?'Блок':'−'+(old.hp-next.hp)+' HP'
 else if(next.hp>old.hp)impact.value='+'+(next.hp-old.hp)+' HP'
 else if(next.armor>old.armor)impact.value='+'+(next.armor-old.armor)+' щит'
 else return
 eventId.value++
}
async function blast(){
 if(!active.value||busy.value)return
 input.drag=undefined;input.selected=-1;guide=[]
 const steps=ultimate(fight.value)
 if(!steps.length)return
 record(steps[steps.length-1],state)
 busy.value=true;locked=true
 action.value=companions[fight.value.hero].power
 if(motion.value){
  cinematic.value=true
  await hold(550)
  cinematic.value=false
 }
 const mage=fight.value.hero!=='tiger'
 if(mage){
  if(motion.value)visual.lightning(clock)
  await hold(arrival)
 }
 for(const [i,next] of steps.entries()){
  if(!mage){
   if(motion.value)visual.claw(clock,i)
   await hold(120)
  }
  enemyHit(mage);report(next)
  await hold(105)
 }
 await hold(alive(fight.value)?120:325)
 action.value=''
 busy.value=false;locked=false
}
let waitingSince:number|undefined
function restartHint(){
 waitingSince=undefined
 guide=[]
}
function autoHint(t:number){
 if(busy.value||input.drag||menu.value||canvas.value?.ownerDocument.hidden||!(mode.value==='training'||active.value)){
  waitingSince=undefined
  return
 }
 if(guide.length)return
 waitingSince??=t
 if(t-waitingSince>=5000){
  input.selected=-1
  guide=hint(state)??[]
 }
}
function paint(raw:number){
 const delta=lastFrame?raw-lastFrame:0
 lastFrame=raw
 step(raw)
 autoHint(raw)
 if(menu.value||mode.value==='ready'){return}
 clock+=delta
 const t=clock
 const p=ctx,d=unit()
 background(p,cells.length,input.selected,guide)
 if(!render(t)){
  cells.forEach((g,i)=>{if(i!==input.selected)draw(g,i,t)})
  if(input.selected>=0)draw(cells[input.selected],input.selected,t,input.drag?.dx,input.drag?.dy,1.13)
 }
 if(motion.value)visual.render(t)
 else visual.clear()
 if(mode.value==='fight')obstacles(p,stones,cave.value,chest)
 illuminate(p,t,d,guide,busy.value,motion.value)
 if(mode.value==='fight')ornaments(p,fight.value,N(),motion.value?t:0)
 if(fx&&t-burst>=520)fx=undefined
 if(fx&&motion.value)effects(p,fx,(t-burst)/520,chain)
}
async function move(a:number,b:number,dx=0,dy=0){
 input.drag=undefined;input.selected=-1;guide=[];message.value='';busy.value=true
 if(state.rocks.includes(a)||state.rocks.includes(b)){message.value=cave.value?'Собери ряд рядом с паутиной':'Собери ряд рядом с камнем';busy.value=false;return}
 const {result,outcomes,started}=turn(state,a,b,mode.value==='fight'?fight.value:undefined)
 if(started&&result){
  fight.value=started
  record(outcomes.at(-1)!,result.state)
 }
 if(result)combo.value=0
 locked=!!result
 await tween(result?105:225,f=>{
  const u=result?1-(1-f)**2:Math.sin(f*Math.PI),v=1-Math.min(1,f*2)
  cells.forEach((g,i)=>{
   const m=i===a?1:i===b?-1:0
   draw(g,i,clock,m*u*(x(b)-x(a))+(i===a?dx*v:0),m*u*(y(b)-y(a))+(i===a?dy*v:0))
  })
 })
 if(result){
  moves.value++;chain=0
  for(const w of result.waves){
   const next=outcomes[chain]
   let pending=!!next
   const apply=()=>{
    if(!pending||!next)return
    pending=false;stones=w.rocks;chest=next.chest
    if(wounds(next)<wounds(fight.value))enemyHit()
    report(next)
   }
   if(next){
    action.value=wounds(next)<wounds(fight.value)?'Залп мечей':''
    if(motion.value)visual.volley(w,N(),clock)
   }
   combo.value=++chain;score.value+=10*w.removed.length*chain
   fx=w;burst=clock
   await tween(143,f=>w.before.forEach((g,i)=>draw(g,i,clock,0,0,w.removed.includes(i)?(1-f*f)*(1+.45*f):1)))
   if(next?.depths){fallingRim=w.after[next.depths.rim]?.id??-1;secondRim=w.after[next.depths.second??-1]?.id??-1}
   await fall(w.after,w.origins,()=>{if(clock-burst>=arrival)apply()})
   apply()
   cells=w.after;fallingRim=secondRim=undefined
  }
  if(mode.value==="fight"&&!alive(fight.value))await hold(230)
  state=result.state
  if(result.reshuffled){message.value='Новая раскладка';cells=state.cells;await fall(cells,cells.map((_,i)=>i-N()*N()))}
 }
 action.value=''
 locked=false;busy.value=false
}
function help(){
 input.selected=-1;guide=hint(state)??[];message.value='Поменяй местами выделенную пару'
}
async function reset(n:number,demo=false){
 locked=true
 restartHint();visual?.clear()
 menu.value=false;busy.value=true;input.selected=-1;input.drag=undefined;guide=[];fx=undefined
 score.value=moves.value=combo.value=0
 size.value=n;state=mode.value==='fight'?layout(fight.value.round,fight.value.seed+fight.value.round,fight.value.seed):board(n,++seed,demo);cells=state.cells
 stones=state.rocks;chest=fight.value.chest
 record(fight.value,state)
 if(demo){const k=Math.floor(n/2)*(n+1);guide=[k,k+1]}
 message.value=demo?'Соедини две подсвеченные фишки':''
 await fall(cells,cells.map((_,i)=>i-n*n))
 locked=false
 busy.value=false
}
function restore(board:Board){
 state=board;cells=board.cells;size.value=board.n
 stones=state.rocks;chest=fight.value.chest
 guide=[];input.selected=-1;input.drag=undefined;fx=undefined;visual.clear()
 action.value=impact.value=message.value=''
 combo.value=moves.value=score.value=0
 locked=false;restartHint()
}
function mount(atlas:HTMLImageElement){
 visual=stage(layer.value!,canvas.value!)
 ctx=canvas.value!.getContext('2d')!
 art=sprites(atlas)
}
function clear(){restartHint();visual?.clear()}
function cancel(){input.drag=undefined;input.selected=-1}
return {mount,restore,reset,paint,clear,cancel,help,blast,report,restartHint,
 input,down,swipe,board:()=>state,locked:()=>locked,resetTime:()=>{lastFrame=0}}
}
