<script setup lang="ts">
import Gate from './Gate.vue'
import {initial,refresh,decode,encode,checkpoint,enter,portals,type Profile} from './progress'
import {currentTime} from '../../core/live-clock'
import {localFile} from '../../core/local-file'
import HealthBar from './HealthBar.vue'
import PerkChoice from './PerkChoice.vue'
import {owned,value,tradeAt} from './perks'
import CompanionPicker from './CompanionPicker.vue'
import {companions,demoRoster,type Companion} from './companions'
import {layout,helper,rules,chambers} from './floors'
import {capacity,factor,startMove,seriesTime,room,visit,advance,begin,draft,choose,ultimate,cost,damage,foes,resolveWave,tick,alive,switchTarget,type Battle} from "./battle"
import {computed,onMounted,onUnmounted,ref} from 'vue'
import {board,hint,play,type Gem,type Wave} from './index'
import {stage} from './effects'
import {arrival} from './volley'
import {portraits} from "./portraits"
import {sprites,jewel,colors} from './jewels'
const canvas=ref<HTMLCanvasElement>(),size=ref(7),score=ref(0),combo=ref(0),moves=ref(0)
const menu=ref(false),busy=ref(false),message=ref(''),motion=ref(true)
let state=layout(0,43), cells=state.cells, art:ReturnType<typeof sprites>, ctx:CanvasRenderingContext2D
let frame=0,clock=0,seed=42,selected=-1,guide:number[]=[],drag:{id:number,i:number,x:number,y:number,dx:number,dy:number}|undefined
let anim:((f:number)=>void)|undefined,fx:Wave|undefined,burst=0,chain=0
const N=()=>state.n, unit=()=>700/N()
const x=(i:number)=>((i%N()+N())%N()+.5)*unit(), y=(i:number)=>(Math.floor(i/N())+.5)*unit()
function draw(g:Gem,i:number,t:number,dx=0,dy=0,scale=1){
 jewel(ctx,art,g,x(i)+dx,y(i)+dy,unit()*scale,t)
}
const props=defineProps<{available:Companion[]}>()
const choices=computed(()=>demoRoster.filter(id=>props.available.includes(id)))
const chosen=ref<Companion>(choices.value[0]??'tiger')
const hero=computed(()=>companions[mode.value==='fight'?fight.value.hero:chosen.value])
const cinematic=ref(false)
const mode=ref<'ready'|'fight'|'training'>('ready')
const fight=ref(begin()),floor=computed(()=>foes[fight.value.round])
const file=localFile('idle2.lab.dungeon.v1')
const now=ref(currentTime())
const profile=ref<Profile>(initial(now.value))
const warning=ref('')
let memoryOnly=false
try{
 const raw=file.read()
 if(raw){
  try{profile.value=decode(raw)}
  catch{memoryOnly=true;warning.value='Сохранение повреждено. Исходная копия сохранена, игра временная.'}
 }
}catch{memoryOnly=true;warning.value='Браузер запретил сохранение. Прогресс доступен до закрытия.'}
const gate=ref(!!profile.value.run)
const journey=ref(false)
const shown=computed(()=>refresh(profile.value,now.value))
const launchReady=ref(false)
const conflict=ref(false)
let lastSave=0
function save(next:Profile){
 if(conflict.value)return false
 if(!memoryOnly){
  try{
   if(!file.write(encode(next))){conflict.value=true;return false}
  }catch{
   memoryOnly=true
   warning.value='Не удалось записать прогресс. До закрытия он доступен в этой вкладке.'
  }
 }
 profile.value=next
 lastSave=currentTime()
 return true
}
function record(f=fight.value,b=state,abandonRun=false){
 if(!journey.value||!profile.value.run)return
 save(checkpoint(profile.value,{fight:f,board:b},currentTime(),abandonRun))
}
function stable(){
 if(!busy.value&&!locked)record()
}
function supply(){
 if(profile.value.run)return
 const a=refresh(profile.value,currentTime()),inventory={...a.inventory}
 for(const n of portals)inventory[n]++
 save({...a,hp:100,crystals:a.crystals+1000,inventory})
}
function startPaid(n:number,fee:number){
 if(!gate.value||!launchReady.value||busy.value||profile.value.run)return
 now.value=currentTime()
 const next=enter(profile.value,now.value,chosen.value,n,fee)
 if(next!==profile.value&&save(next))restore()
}
function restore(){
 const run=profile.value.run
 if(!gate.value||!launchReady.value||!run)return
 chosen.value=run.fight.hero
 fight.value={...run.fight}
 state=run.board;cells=state.cells;size.value=state.n
 stones=state.rocks;chest=fight.value.chest
 guide=[];selected=-1;drag=undefined;fx=undefined;visual.clear()
 action.value=impact.value=message.value=''
 combo.value=moves.value=score.value=0
 firstPick.value=menu.value=abandon.value=false
 previous=0;locked=false;restartHint()
 journey.value=true;gate.value=false;mode.value='fight'
}
function leave(){
 if(busy.value)return
 if(journey.value)record(fight.value,state,true)
 pick()
}
const route=ref(1)
const cave=computed(()=>mode.value==='fight'&&fight.value.round>=10)
const boost=computed(()=>factor(fight.value.streak))
const rule=computed(()=>fight.value.rule?rules[fight.value.rule]:null)
const encounter=computed(()=>room(fight.value))
const trade=computed(()=>tradeAt(encounter.value))
const tradeRank=computed(()=>trade.value?fight.value.perks[trade.value.id]??0:0)
function collect(option:0|1){
 if(!ended.value||menu.value)return
 fight.value=visit(fight.value,option)
 stable()
}
const firstPick=ref(false),abandon=ref(false)
const cards=computed(()=>mode.value==='fight'&&!busy.value?draft(fight.value,firstPick.value):[])
const taken=computed(()=>owned(fight.value.perks))
function take(id:string){
 if(busy.value||!cards.value.length)return
 const picked=choose(fight.value,id,firstPick.value)
 if(picked===fight.value)return
 fight.value=picked
 if(firstPick.value){firstPick.value=false;previous=0}
 else void launch(true)
}
const foe=computed(()=>fight.value.targetAdd?helper:floor.value)
const other=computed(()=>fight.value.targetAdd?floor.value:helper)
const targetHp=computed(()=>fight.value.targetAdd?fight.value.add:fight.value.enemy)
const elapsed=computed(()=>fight.value.targetAdd?fight.value.addTime:fight.value.elapsed)
const otherSeconds=computed(()=>Math.ceil((other.value.period-(fight.value.targetAdd?fight.value.elapsed:fight.value.addTime))/100)/10)
const stock=computed(()=>Math.floor(fight.value.charge/cost))
const limit=computed(()=>capacity(fight.value))
const full=computed(()=>stock.value>=limit.value)
const progress=computed(()=>fight.value.charge%cost)
const note=computed(()=>{
 const s=fight.value
 if(floor.value.limit&&s.rule)return 'Осталось '+Math.ceil(s.remaining/1000)+' с · '+rules[s.rule].name+(s.rule==='spores'?' +'+s.spores:'')
 if(floor.value.guard&&s.rule)return 'Щит '+s.ward+' · '+rules[s.rule].name+(s.rule==='spores'?' +'+s.spores:'')
 if(s.rule==='spores')return 'Споры '+s.spores+'/5 · Сердца очищают споры'
 if(s.enemy&&s.add)return 'Коснись второго врага сверху для смены цели'
 if(s.chest)return 'Ряд на сундуке +20 · Украдено '+s.stolen+' золота'
 if(cave.value&&s.rule&&!floor.value.limit)return rules[s.rule].tip
 if(floor.value.thief)return 'Сундук открыт · Вор крадёт по 3 золота'
 if(floor.value.guard)return 'Щит врага '+s.ward+' · Обновляется раз в 2 удара'
 if(floor.value.limit)return 'Осталось '+Math.ceil(s.remaining/1000)+' с'
 return floor.value.tip
})
function aim(){
 if(!busy.value&&active.value){restartHint();fight.value=switchTarget(fight.value);stable();impact.value='';message.value=''}
}
const wounds=(s:Battle)=>s.enemy+s.ward+(s.summoned||!foes[s.round].king?s.add:helper.hp)
let stones:number[]=[],chest=false
const ended=computed(()=>mode.value==='fight'&&(!fight.value.hp||!alive(fight.value))&&!busy.value)
const active=computed(()=>mode.value==='fight'&&!firstPick.value&&!menu.value&&!!fight.value.hp&&alive(fight.value))
const seconds=computed(()=>Math.ceil((foe.value.period-elapsed.value)/100)/10)
const action=ref('')
const impact=ref(''),eventId=ref(0)
const layer=ref<HTMLCanvasElement>()
let visual:ReturnType<typeof stage>
let previous=0,locked=false,lastFrame=0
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
 if(loss>0)impact.value='−'+loss
 else if(next.strikes+next.addStrikes>old.strikes+old.addStrikes)impact.value=next.hp===old.hp?'Блок':'−'+(old.hp-next.hp)+' HP'
 else if(next.hp>old.hp)impact.value='+'+(next.hp-old.hp)+' HP'
 else if(next.armor>old.armor)impact.value='+'+(next.armor-old.armor)+' щит'
 else return
 eventId.value++
}
function step(t:number){
 if(gate.value&&Math.abs(currentTime()-now.value)>=1000)now.value=currentTime()
 if(conflict.value)return
 const delta=previous?t-previous:0
 previous=t
 if(!active.value||locked)return
 if(delta>1500){pause();return}
 const next=tick(fight.value,delta,busy.value)
 if(!next.hp){drag=undefined;selected=-1}
 const struck=next.strikes+next.addStrikes!==fight.value.strikes+fight.value.addStrikes
 if(struck)report(next)
 else fight.value=next
 if(journey.value&&(!next.hp||struck||currentTime()-lastSave>=1000))record()
}
function pick(){
 if(busy.value)return
 gate.value=journey.value;journey.value=false;now.value=currentTime()
 mode.value='ready';menu.value=false;previous=0;impact.value=''
 firstPick.value=false;abandon.value=false;fight.value=begin(0,chosen.value)
 restartHint();visual?.clear()
}
function pause(){
 stable()
 restartHint()
 drag=undefined;selected=-1;previous=0;menu.value=true
}
function resume(){abandon.value=false;previous=0;menu.value=false}
async function blast(){
 if(!active.value||busy.value)return
 drag=undefined;selected=-1;guide=[]
 const steps=ultimate(fight.value)
 if(!steps.length)return
 record(steps[steps.length-1])
 busy.value=true;locked=true
 action.value=hero.value.power
 if(motion.value){
  cinematic.value=true
  await hold(550)
  cinematic.value=false
 }
 const mage=fight.value.hero==='cel'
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
async function launch(next=false,round=0,charged=false,lab=false){
 if(busy.value||(!next&&!choices.value.includes(chosen.value)))return
 if(next&&(!ended.value||cards.value.length))return
 if(!next&&mode.value==='fight'&&!ended.value)return
 firstPick.value=lab&&!next
 if(next&&encounter.value>=0)return
 fight.value=next?advance(fight.value):begin(round,chosen.value,42+route.value,lab)
 if(!next){journey.value=false;route.value=route.value%999+1}
 if(charged&&!next&&round===6)fight.value.charge=3*cost
 impact.value='';mode.value='fight';locked=true
 await reset(floor.value.n)
 previous=0;locked=false
}
function practice(n:number,demo=false){
 if(mode.value==='fight')return
 mode.value='training'
 void reset(n,demo)
}
function visibility(){
 restartHint()
 if(canvas.value?.ownerDocument.hidden&&mode.value==='fight'&&!ended.value)pause()
}
let waitingSince:number|undefined
function restartHint(){
 waitingSince=undefined
 guide=[]
}
function autoHint(t:number){
 if(busy.value||drag||menu.value||visibilityHost?.hidden||!(mode.value==='training'||active.value)){
  waitingSince=undefined
  return
 }
 if(guide.length)return
 waitingSince??=t
 if(t-waitingSince>=5000){
  selected=-1
  guide=hint(state)??[]
 }
}
function illuminate(p:CanvasRenderingContext2D,t:number,d:number){
 if(guide.length!==2||busy.value)return
 const [a,b]=guide,pulse=motion.value?(1+Math.cos(t/200))/2:1
 p.save()
 p.strokeStyle='#fff2a1';p.shadowColor='#ffb619';p.shadowBlur=9+15*pulse
 p.lineWidth=4+3*pulse;p.globalAlpha=.65+.35*pulse
 for(const i of guide){
  p.beginPath();p.roundRect(x(i)-d/2+4,y(i)-d/2+4,d-8,d-8,13);p.stroke()
 }
 p.translate((x(a)+x(b))/2,(y(a)+y(b))/2)
 if(a%N()===b%N())p.rotate(Math.PI/2)
 p.scale(d/100,d/100);p.fillStyle='#251b34';p.lineWidth=2.5;p.shadowBlur=0
 p.beginPath();p.roundRect(-22,-13,44,26,11);p.fill();p.stroke()
 p.stroke(new Path2D('M-13 0H13 M-7 -6L-13 0 -7 6 M7 -6L13 0 7 6'))
 p.restore()
}
function paint(raw:number){
 const delta=lastFrame?raw-lastFrame:0
 lastFrame=raw
 step(raw)
 autoHint(raw)
 if(menu.value||mode.value==='ready'){frame=requestAnimationFrame(paint);return}
 clock+=delta
 const t=clock
 const p=ctx,d=unit()
 p.clearRect(0,0,700,700)
 for(let i=0;i<cells.length;i++){
  const marked=selected===i||guide.includes(i)
  p.fillStyle=marked?'#ffcf643b':(i+Math.floor(i/N()))%2?'#24325a85':'#131831a8'
  p.beginPath();p.roundRect(x(i)-d/2+2,y(i)-d/2+2,d-4,d-4,14);p.fill()
  if(marked){p.strokeStyle='#ffe398';p.lineWidth=4;p.stroke()}
 }
 if(anim)anim(t)
 else {
  cells.forEach((g,i)=>{if(i!==selected)draw(g,i,t)})
  if(selected>=0)draw(cells[selected],selected,t,drag?.dx,drag?.dy,1.13)
 }
 if(motion.value)visual.render(t)
 else visual.clear()
 if(mode.value==='fight'){
  for(const k of stones){
   p.save();p.translate(x(k),y(k));p.scale(d/100,d/100)
   if(cave.value){
    p.strokeStyle='#dbfbffda';p.lineWidth=2
    for(let j=0;j<8;j++){
     p.rotate(Math.PI/4);p.beginPath();p.moveTo(0,0);p.lineTo(0,-49);p.stroke()
     for(const r of [19,36,48]){
      p.beginPath();p.moveTo(0,-r);p.quadraticCurveTo(r*.31,-r*.64,r*.707,-r*.707);p.stroke()
     }
    }
    p.restore();continue
   }
   p.lineWidth=10;p.strokeStyle='#77778a';p.fillStyle='#24253a32'
   const stone=new Path2D('M-45 -16 L-24 -42 24 -42 45 -14 40 26 19 42 -33 39 -45 18Z')
   p.fill(stone);p.stroke(stone)
   p.strokeStyle='#ffe1a4';p.lineWidth=2.5;p.stroke(stone)
   p.strokeStyle='#332e45';p.stroke(new Path2D('M-24 -42 L-15 -35 -21 -28 M19 42 L10 35 17 30'))
   p.restore()
  }
  if(chest){
   p.save();p.translate(x(24),y(24));p.fillStyle='#802e10';p.lineWidth=3;p.strokeStyle='#ffe17a'
   p.beginPath();p.roundRect(-29,3,58,37,7);p.fill();p.stroke()
   p.fillStyle='#ffd16a';p.fillRect(-28,16,56,5);p.fillRect(-6,14,12,14);p.restore()
  }
 }
 illuminate(p,t,d)
 if(fx&&motion.value)effects(p,fx,(t-burst)/520)
 frame=requestAnimationFrame(paint)
}
function effects(p:CanvasRenderingContext2D,w:Wave,f:number){
 if(f>=1){fx=undefined;return}
 const d=unit()
 p.save();p.globalCompositeOperation='lighter'
 for(const k of w.removed){
  const color=colors[w.before[k].kind]
  p.save();p.translate(x(k),y(k));p.globalAlpha=(1-f)**2
  p.strokeStyle=color;p.fillStyle=color;p.lineWidth=6*(1-f)
  p.beginPath();p.arc(0,0,d*(.22+f*.75),0,7);p.stroke()
  for(let j=0;j<10;j++){
   const a=k*7+j*2.4,r=d*(.14+(2*f-f*f)*(.55+j%4*.26))
   p.save();p.translate(Math.cos(a)*r,Math.sin(a)*r+55*f*f);p.rotate(a+f*5)
   p.fillStyle=j%3?color:'#fff4c4';p.fillRect(-3,-8,6,16);p.restore()
  }
  if(w.fired.includes(k)){
   const power=w.before[k].power
   const beam=()=>{p.fillStyle=color;p.fillRect(-700,-12,1400,24);p.fillStyle='#fff';p.fillRect(-700,-4,1400,8)}
   if(power==='row'||power==='cross')beam()
   if(power==='column'||power==='cross'){p.rotate(Math.PI/2);beam()}
   if(power==='blast'||power==='nova'){
    p.beginPath();p.arc(0,0,d*(.4+f*3),0,7);p.lineWidth=18;p.stroke()
    if(power==='nova')for(const i of w.removed){
     p.beginPath();p.moveTo(0,0);p.lineTo(x(i)-x(k),y(i)-y(k));p.lineWidth=3;p.stroke()
    }
   }
  }
  p.restore()
 }
 p.restore()
 if(chain>1){
  p.save();p.globalAlpha=Math.min(1,(1-f)*3);p.font='bold 64px Georgia';p.textAlign='center'
  p.strokeStyle='#27123c';p.lineWidth=10;p.fillStyle='#fff2af'
  const label='×'+chain;p.strokeText(label,350,348-f*100);p.fillText(label,350,348-f*100);p.restore()
 }
}
function tween(ms:number,render:(f:number)=>void){
 return new Promise<void>(done=>{
  let start:number|undefined
  anim=t=>{
   start??=t
   const f=motion.value?Math.min(1,(t-start)/ms):1
   render(f)
   if(f===1){anim=undefined;done()}
  }
 })
}
function hold(ms:number){
 return tween(ms,()=>cells.forEach((g,i)=>draw(g,i,clock)))
}
function fall(after:Gem[],from:number[],update?:()=>void){
 return tween(365,f=>{
  update?.()
  after.forEach((g,i)=>{
  const h=y(i)-y(from[i])
  const u=Math.min(1,f*(1.04+.28/(1+h/unit()))),v=Math.min(1,u/.78)
  const bounce=u>.78?Math.sin((u-.78)/.22*Math.PI)*unit()*.075:0
  draw(g,i,clock,0,-h*(1-v*v)-(h?bounce:0))
  })
 })
}
async function move(a:number,b:number,dx=0,dy=0){
 drag=undefined;selected=-1;guide=[];message.value='';busy.value=true
 if(state.rocks.includes(a)||state.rocks.includes(b)){message.value=cave.value?'Собери ряд рядом с паутиной':'Собери ряд рядом с камнем';busy.value=false;return}
 const result=play(state,a,b)
 const outcomes:Battle[]=[]
 if(result&&mode.value==='fight'){
  fight.value=startMove(fight.value)
  let f=fight.value
  for(const wave of result.waves){
   f=resolveWave(f,wave,outcomes.length+1)
   outcomes.push(f)
  }
  record(f,result.state)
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
   await fall(w.after,w.origins,()=>{if(clock-burst>=arrival)apply()})
   apply()
   cells=w.after
  }
  if(mode.value==="fight"&&!alive(fight.value))await hold(230)
  state=result.state
  if(result.reshuffled){message.value='Новая раскладка';cells=state.cells;await fall(cells,cells.map((_,i)=>i-N()*N()))}
 }
 action.value=''
 locked=false;busy.value=false
}
function point(e:PointerEvent){
 const r=canvas.value!.getBoundingClientRect()
 return [(e.clientX-r.left)*700/r.width,(e.clientY-r.top)*700/r.height]
}
function down(e:PointerEvent){
 if(firstPick.value||busy.value||drag||menu.value||mode.value==="ready"||ended.value)return
 const [px,py]=point(e),i=Math.floor(px/unit())+N()*Math.floor(py/unit())
 if(px<0||py<0||px>=700||py>=700)return
 restartHint();message.value=''
 if(selected>=0&&Math.abs(x(i)-x(selected))+Math.abs(y(i)-y(selected))<unit()*1.1&&i!==selected){
  void move(selected,i);return
 }
 canvas.value!.setPointerCapture(e.pointerId)
 selected=i;drag={id:e.pointerId,i,x:px,y:py,dx:0,dy:0}
}
function swipe(e:PointerEvent){
 if(!drag||drag.id!==e.pointerId)return
 const [px,py]=point(e),a=drag.i,dx=px-drag.x,dy=py-drag.y
 const horizontal=Math.abs(dx)>Math.abs(dy)
 const b=a+(horizontal?Math.sign(dx):Math.sign(dy)*N())
 if(b<0||b>=cells.length||Math.abs(x(a)-x(b))>unit()*1.1)return
 drag.dx=horizontal?dx:0;drag.dy=horizontal?0:dy
 if(Math.max(Math.abs(dx),Math.abs(dy))>unit()*.34)
  void move(a,b,Math.sign(drag.dx)*unit()*.34,Math.sign(drag.dy)*unit()*.34)
}
function help(){
 selected=-1;guide=hint(state)??[];message.value='Поменяй местами выделенную пару'
}
async function reset(n:number,demo=false){
 restartHint();visual?.clear()
 menu.value=false;busy.value=true;selected=-1;drag=undefined;guide=[];fx=undefined
 score.value=moves.value=combo.value=0
 size.value=n;state=mode.value==='fight'?layout(fight.value.round,fight.value.seed+fight.value.round,fight.value.seed):board(n,++seed,demo);cells=state.cells
 stones=state.rocks;chest=fight.value.chest
 record()
 if(demo){const k=Math.floor(n/2)*(n+1);guide=[k,k+1]}
 message.value=demo?'Соедини две подсвеченные фишки':''
 await fall(cells,cells.map((_,i)=>i-n*n))
 busy.value=false
}
const sheet=ref<HTMLImageElement>(),fungi=ref<HTMLImageElement>()
const mines=ref<string[]>([]),mushrooms=ref<string[]>([])
const faces=computed(()=>cave.value?mushrooms.value:mines.value)
const atlas=ref<HTMLImageElement>()
let disposed=false
let visibilityHost:Document|undefined
onMounted(async()=>{
 visibilityHost=canvas.value!.ownerDocument
 visibilityHost.addEventListener('visibilitychange',visibility)
 visibilityHost.defaultView?.addEventListener('pagehide',stable)
 await Promise.all([atlas.value!.decode(),sheet.value!.decode(),fungi.value!.decode()])
 if(disposed)return
 visual=stage(layer.value!,canvas.value!)
 mines.value=portraits(sheet.value!)
 mushrooms.value=portraits(fungi.value!,true)
 ctx=canvas.value!.getContext('2d')!;art=sprites(atlas.value!);frame=requestAnimationFrame(paint);launchReady.value=true
})
onUnmounted(()=>{visibilityHost?.defaultView?.removeEventListener('pagehide',stable);visibilityHost?.removeEventListener("visibilitychange",visibility);disposed=true;cancelAnimationFrame(frame)})
</script>
<template>
<main :class="[chosen,{cave,choosing:mode==='ready',frozen:mode==='fight'&&fight.freeze>0}]">
 <aside v-if="conflict" style="z-index:50"><div>Сохранение изменено в другой вкладке. Открой игру заново, чтобы продолжить с последней записи.</div></aside>
 <Gate v-if="gate&&mode==='ready'" :ready="launchReady" :profile="shown" :hero="chosen" :now="now" :warning="warning" @back="gate=false" @go="startPaid" @resume="restore" @supply="supply"/>
 <CompanionPicker v-else-if="mode==='ready'&&choices.length" :options="choices" :selected="chosen" @choose="chosen=$event" @enter="now=currentTime();gate=true" @test="launch(false,6,true)" @lab="launch(false,0,false,true)" @train="practice(7)" @menu="pause"/>
 <aside v-if="!choices.length&&!profile.run&&mode==='ready'"><div>Для спуска нужна полученная SSR-героиня.</div></aside>
 <img hidden ref="fungi" src="../../../art/dungeon/fungi.webp?inline" alt="">
 <img hidden ref="sheet" src="../../../art/dungeon/goblins.webp?inline" alt="">
 <img hidden ref="atlas" src="../../../art/dungeon/tokens.webp?inline" alt="">
 <header><button aria-label="Правила и настройки" @click="pause">{{mode==='fight'?'II':'☰'}}</button>
 <button class="other" v-if="mode==='fight'&&fight.enemy&&fight.add" :disabled="busy" @click="aim">
 <img :src="faces[other.face]" alt=""><span>{{fight.round+1}} · {{other.name}} · {{fight.targetAdd?fight.enemy:fight.add}} HP<br>Удар {{fight.targetAdd?damage(fight):helper.hits[0]}} · {{otherSeconds.toFixed(1)}} с ⇄</span></button>
 <div v-else><small>{{mode==='training'?'ТРЕНИРОВКА':'ЭТАЖ '+(fight.round+1)+' / '+foes.length}}</small><h1>{{cave?'Грибные пещеры':'Заброшенные шахты'}}</h1></div>
 <button aria-label="Подсказка" :disabled="busy||mode==='ready'||ended" @click="help">?</button></header>
 <div class="vista"><i v-for="k in 23" :key="k" :style="{'--k':k}"></i>
 <div v-if="cave&&rule" class="rule">{{rule.name}}<span v-if="floor.guard"> · Щит {{fight.ward}}</span></div>
 <div v-if="mode!=='training'" class="arena"  :class="{danger:seconds<=1.5,boss:floor.guard||floor.king}">
  <div class="crest" :key="fight.round+'-'+fight.strikes" :class="{lunge:motion&&fight.strikes}"><img v-if="faces.length" class="portrait" :src="faces[foe.face]" :alt="foe.name"></div>
  <div class="enemy">
   <strong>{{foe.name}}</strong>
   <div class="meter"><em :style="{width:targetHp/foe.hp*100+'%'}"></em><span>{{targetHp}} / {{foe.hp}}</span></div>
   <div v-if="fight.freeze" class="intent"><span>Стазис</span><strong>{{(fight.freeze/1000).toFixed(1)}} с</strong></div>
   <div v-else class="intent"><span>Удар · {{fight.targetAdd?helper.hits[0]:damage(fight)}} урона</span><strong>{{seconds.toFixed(1)}} с</strong></div>
   <div class="timer"><em :style="{width:(1-elapsed/foe.period)*100+'%'}"></em></div>
  </div>
  <output v-if="impact&&motion" :key="eventId">{{impact}}</output>
 </div></div>
 <section v-if="mode==='training'"><div>Очки<b>{{score}}</b></div><div>Комбо<b>×{{combo}}</b></div><div>Ходы<b>{{moves}}</b></div></section>
 <section v-else class="player">
 <HealthBar :hp="fight.hp" :motion="motion"/>
 <div class="resources" :key="fight.round+':'+fight.strikes+':'+fight.addStrikes" :class="{hit:motion&&(fight.strikes||fight.addStrikes)}">
 <div data-stat="armor">Щит<b>{{fight.armor}}</b></div>
 <div data-stat="gold">Золото<b>{{fight.gold}}</b></div><div data-stat="ore">Руда<b>{{fight.ore}}</b></div></div>
 </section>
 <article :class="{series:mode==='fight'&&fight.streak,hot:boost>=2,maxed:boost===3,animated:motion}">
 <div v-if="mode==='fight'&&fight.streak" class="fuse">
  <span :style="{transform:'scaleX('+fight.streakMs/seriesTime(fight)+')'}"></span>
  <strong :key="fight.streak">×{{String(boost).replace('.',',')}}</strong>
 </div>
 <canvas ref="canvas" width="700" height="700" aria-label="Поле три в ряд" @pointerdown="down" @pointermove="swipe" @pointerup="swipe($event); drag=undefined" @pointercancel="drag=undefined"></canvas></article>
 <footer v-if="mode==='training'"><span>{{message||'Собери три фишки в ряд пальцем'}}</span>
 <nav><button :disabled="busy" @click="practice(size,true)">✦ Спецфишки</button><button :disabled="busy" @click="practice(size)">Новое поле</button>
 <button :disabled="busy" @click="launch()">В бой</button></nav></footer>

 <footer v-else-if="mode==='fight'" class="live">{{message||(busy&&action?action:busy&&combo>1?'Каскад ×'+combo:note)}}
 <div v-if="fight.round<6" class="progress"><div class="avatar" :aria-label="hero.name"></div><span v-for="(_,i) in foes.slice(0,10)" :key="i" :class="{past:i<fight.round,here:i===fight.round}">{{i+1}}</span></div>
 <button v-else class="magic"  :disabled="busy||fight.charge<cost" @click="blast"><em :style="{width:full?'100%':progress/cost*100+'%'}"></em><span class="avatar"></span><span>{{hero.power}}</span><b>×{{stock}}/{{limit}}</b><span v-if="full">МАКС</span><span v-else>{{progress}} / {{cost}}</span></button></footer>
 <div v-if="cinematic" class="cutin"><div class="banner"><span>{{hero.name}}</span><strong>{{hero.power}}</strong></div></div>
 <canvas ref="layer"  class="vfx" aria-hidden="true"></canvas>
 <PerkChoice v-if="cards.length&&!menu" :cards="cards" :motion="motion" :hero="hero.name" :floor="fight.round+(firstPick?1:2)" :ranks="fight.perks" @take="take"/>
 <aside v-if="ended&&!menu&&encounter>=0" class="chamber"><div>
 <template v-if="trade">
 <small>ВСТРЕЧА · ЭТАЖ {{fight.round+1}}</small>
 <h2>{{trade.name}}</h2>
 <p>В обмен на добычу предлагает усиление до конца спуска.</p>
 <div class="deal"><small>РЕДКОЕ · {{['I','II','III','МАКС'][tradeRank]}}</small>
 <h2>{{trade.perk.title}}</h2>{{trade.perk.condition}}<br>
 <strong>+{{trade.perk.values[Math.min(2,tradeRank)]}} {{trade.perk.unit}}</strong></div>
 <HealthBar :hp="fight.hp" :motion="motion"/>
 <p>В сумке · {{fight.gold}} золота · {{fight.ore}} руды</p>
 <button :disabled="tradeRank>=3||fight[trade.currency]<trade.price" @click="collect(0)">{{tradeRank>=3?'Высший ранг':fight[trade.currency]<trade.price?'Не хватает добычи':tradeRank?'Улучшить':'Взять'}} · {{trade.price}} {{trade.currency==='gold'?'золота':'руды'}}</button>
 <button @click="collect(1)">Отдохнуть · +12 HP бесплатно</button>
 </template>
 <template v-else>
 <small>ТАЙНАЯ КОМНАТА · ЭТАЖ {{fight.round+1}}</small>
 <h2>{{chambers[encounter].name}}</h2>
 <p>{{chambers[encounter].text}}</p>
 <HealthBar :hp="fight.hp" :motion="motion"/>
 <strong>Ульта ×{{stock}}/{{limit}} · {{full?'МАКС':progress+' / '+cost}}</strong>
 <button :disabled="encounter===2&&fight.hp<=10" @click="collect(0)">{{chambers[encounter].a}}</button>
 <button :disabled="encounter===0&&full" @click="collect(1)">{{encounter===0&&full?'Запас ульт полон':chambers[encounter].b}}</button>
 </template>
 </div></aside>
 <aside v-else-if="ended&&!menu&&!cards.length"><div class="result">
 <small>ЭТАЖ {{fight.round+1}} / {{foes.length}}</small>
 <h2>{{!fight.remaining?'Время вышло':!fight.hp?'Спуск окончен':fight.round===foes.length-1?'Пещеры зачищены!':'Победа!'}}</h2>
 <HealthBar :hp="fight.hp" :motion="motion"/>
 <p>{{fight.gold}} золота · {{fight.ore}} руды</p>
 <p>{{journey&&(!fight.hp||fight.round===foes.length-1)?'Добыча в тестовом хранилище.':'Добыча тестовая и остаётся в этой песочнице.'}}</p>
 <template v-if="fight.hp&&fight.round<foes.length-1">
 <p v-if="fight.round===9">Открыты Грибные пещеры</p>
 <p>Дальше — {{foes[fight.round+1].name}}. {{foes[fight.round+1].tip}}</p>
 <button @click="launch(true)">Следующий бой</button></template>
 <button v-else-if="!journey" @click="launch(false,0,false,fight.lab)">Новый спуск</button>
 <button v-if="!fight.hp||fight.round===foes.length-1" @click="pick">{{journey?'К карте глубин':'Выбор героини'}}</button>
 </div></aside>
 <aside v-if="abandon"><div>
 <h2>Завершить забег?</h2>
 <p>Героиня, усиления и тестовая добыча сбросятся. Продолжить этот забег будет нельзя.</p>
 <button @click="resume">Вернуться в бой</button>
 <button @click="leave">Завершить забег</button>
 </div></aside>
 <aside v-else-if="menu" @click.self="resume"><div>
 <h2>{{mode==='fight'?'Пауза':'Подземелье · V0.9'}}</h2>
 <template v-if="mode==='fight'">
 <strong>{{hero.name}} · {{journey?'Обычный спуск':fight.lab?'Испытание усилений':'Тренировка'}}</strong>
 <p v-if="journey">{{warning||'Забег сохранён. Можно закрыть игру.'}}</p>
 <p v-if="!taken.length">{{fight.lab?'Выбор перед каждым этажом':'Первое усиление после 5-го этажа'}}</p>
 <div v-for="p in taken" :key="p.id" class="taken"><strong>{{p.title}} · {{['','I','II','III'][fight.perks[p.id]!]}}</strong><br>{{p.condition}} · {{value(fight.perks,p.id)}} {{p.unit}}</div>
 <p v-if="rule">{{rule.name}} · {{rule.tip}}</p>
 <p>Этаж {{fight.round+1}} · {{floor.name}}. {{floor.tip}} Здоровье и заряд сохраняются, щит сбрасывается.</p></template>
 <template v-else><p>Тренировка · без оплаты и рекордов</p>
 <button class="route" @click="route=route%999+1">Маршрут №{{route}} · сменить ↻</button>
 <h3>Заброшенные шахты</h3>
 <div class="select"><button v-for="(f,i) in foes.slice(0,10)"  :key="i" :disabled="busy" @click="launch(false,i)">{{i+1}}</button></div>
 <h3>Грибные пещеры</h3>
 <div class="select"><button v-for="(f,i) in foes.slice(10)" :key="i" :disabled="busy" @click="launch(false,i+10)">{{i+11}}</button></div></template>
 <p>Сделай следующий удачный ход за {{seriesTime(fight)/1000}} с. Серия усиливает мечи, золото и руду до ×3. Время анимаций не считается.</p>
 <p>Три меча наносят {{hero.sword*3}} урона, три щита дают 6 брони, три сердца лечат на 3 HP. Базовый предел брони — 30. Враг атакует по таймеру. Во время каскада отсчёт стоит.</p>
 <p>{{hero.name}} · {{hero.passive}} {{hero.power}} с 7-го этажа за каждые 9 зарядов. Запас до 5 ульт. «Резерв магии» повышает лимит до 6, 7 или 8. Лишний заряд сгорает. Одно нажатие расходует одну ульту. {{hero.detail}} Золото и руда тестовые.</p>
 <p>Через 5 секунд без хода подсветится пара. Кнопка «?» покажет её сразу. Фишка в камне участвует в рядах, но двигать её нельзя. Четвёрка создаёт луч, пятёрка очищает цвет, угол даёт взрыв, буква Т — крест.</p>
 <label><input type="checkbox" v-model="motion"> Анимации и вспышки</label>
 <template v-if="mode!=='fight'"><p>Начать тренировку на поле</p>
 <nav><button v-for="n in [5,6,7,8]" :key="n" @click="practice(n)">{{n}}×{{n}}</button></nav></template>
 <button @click="resume">Продолжить</button>
 <button v-if="mode==='fight'" :disabled="busy" @click="abandon=true">Прервать забег</button>
 <button v-if="mode==='training'" :disabled="busy" @click="pick">Выбор героини</button>
 </div></aside>
</main>
</template>
<style>
*{box-sizing:border-box}
body{margin:0;background:#050817;color:#ffebbe;font:15px system-ui;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
main{position:relative;isolation:isolate;margin:auto;width:min(100%,55dvh,520px);height:100dvh;min-height:480px;display:flex;flex-direction:column;padding:0 3.2% max(10px,env(safe-area-inset-bottom));padding-inline:min(3vw,14px);overflow:hidden;background:#090c20}
main:before{content:'';position:absolute;inset:0 0 auto;height:52%;background:linear-gradient(#050719db,transparent 38%,transparent 52%,#090c20 99%),url('../../../art/dungeon/mine.webp?inline') center 48%/cover;z-index:-1}
header,section,nav{display:flex;align-items:center;justify-content:space-between;text-align:center}
header{margin-top:max(10px,env(safe-area-inset-top));text-shadow:0 2px 5px black}
small{font:bold 10px system-ui;letter-spacing:2px;color:#ffdc90}
h1,h2{font: bold clamp(17px,5vw,24px) Georgia,serif;margin:3px 0;color:#fff3d9}
button{background:linear-gradient(#283454ee,#11172dee);border:1px solid #987845;color:#ffe4a8;box-shadow:inset 0 0 0 2px #12162d,0 3px 10px #06071999;border-radius:12px;padding:0 12px;min-height:42px;font:bold 14px system-ui;cursor:pointer}
button:active{transform:scale(.95)}
header button{font:23px Georgia;width:42px;padding:0;border-radius:50%}
.vista{flex:1;position:relative;pointer-events:none}
i{position:absolute;left:calc(mod(var(--k)*37,100)*1%);bottom:0;width:3px;height:3px;border-radius:50%;background:#fff6be;box-shadow:0 0 6px 2px #ffae41;animation:float 4s infinite ease-in-out;animation-delay:calc(var(--k)*-.79s)}
@keyframes float{0%,100%{opacity:0}50%{opacity:.9}100%{transform:translate(22px,-16vh)}}
section{margin:6px 3% 12px;background:linear-gradient(90deg,transparent,#0d102ac9 10% 90%,transparent);padding:5px 0;text-shadow:0 1px 4px black}
section div{flex:1;letter-spacing:1.6px;color:#e4ddff;font-size:10px;text-transform:uppercase}
section div+div{border-left:1px solid #efc47d70}
b{display:block;color:#ffdf92;font: bold 24px Georgia}
article{position:relative;background:linear-gradient(145deg,#ffe598,#885637 22%,#f8c880 43%,#714335 74%,#ffd996);padding:3px;border-radius:18px;box-shadow:0 0 32px #5237867a,0 9px 25px #02030e}
article:before,article:after{content:'';position:absolute;top:-7px;left:calc(50% - 7px);height:12px;width:12px;background:linear-gradient(130deg,#fff,#51eaff 40%,#3725ac 80%);border:2px solid #ffe29d;transform:rotate(45deg);box-shadow:0 0 12px #43f3ff}
article:after{top:auto;bottom:-7px}
canvas{display:block;width:100%;aspect-ratio:1;background:#090f27;border:4px solid #10132c;border-radius:15px;touch-action:none}
footer{text-align:center;color:#cacbe3;font-size:13px;margin:2.4vh 0 1vh}
nav{gap:10px;margin-top:1.6vh}
nav button{flex:1;padding:0 5px}
footer button:first-child{background:linear-gradient(#64419e,#302052);border-color:#d4a8ff;color:#fff1d2}
aside{position:absolute;inset:0;background:#04051acc;display:grid;place-items:center;padding:15px;z-index:3}
aside>div{padding:20px;background:#101631;border:1px solid #dbb87b;border-radius:18px;color:#d9defa;max-height:88dvh;overflow:auto}
aside>div>button{width:100%;margin-top:16px}
@media(max-height:650px){footer{margin:12px 0 0}section{margin:3px 0 9px}b{font-size:18px}header{margin-top:4px}nav{margin-top:6px}}
.arena{position:absolute;bottom:0;width:100%;display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(120deg,#10182cf5,#11142dec);border:1px solid #caa469;border-radius:16px;box-shadow:0 5px 15px #05051d88}
.crest{flex:0 0 36%;align-self:stretch;position:relative}
.portrait{position:absolute;bottom:-10px;left:50%;transform:translateX(-50%);width:min(114%,24dvh,214px);max-height:23dvh;object-fit:contain;object-position:bottom;filter:drop-shadow(0 3px 6px #020416b0)}
@media(max-height:730px){.portrait{bottom:-5px;width:112%;max-height:18dvh}}
@media(max-height:650px){.portrait{max-height:15dvh}.crest{flex-basis:30%}}
@media(max-width:340px){.enemy strong{font-size:14px}.intent span{font-size:11px}}
.enemy{flex:1;font: bold 17px Georgia}
.meter,.timer,.magic{position:relative;overflow:hidden;border-radius:8px;isolation:isolate}
.meter{background:#41192d;margin:5px 0;text-align:center;font:bold 12px/17px system-ui;color:white;text-shadow:0 1px 3px black}
em{position:absolute;inset:0 auto 0 0;background:linear-gradient(#fb755e,#b52250);z-index:-1}
.intent{display:flex;align-items:center;justify-content:space-between;font:13px system-ui;color:#ffcf9e;font-variant-numeric:tabular-nums}
.timer{margin-top:4px;height:4px;background:#514357}
.timer em{background:#ffc968}
.danger{border-color:#ff6157;box-shadow:0 0 15px #ff512766}
.danger .intent{color:#ff786e}
.player{flex-direction:column;margin:6px 0 11px;padding:3px 9px;background:#0d102aee;border-radius:10px}
.resources{display:flex;width:100%;align-items:center;border-radius:6px}
.resources div{font-size:9px;letter-spacing:.5px;display:flex;justify-content:center;align-items:center;gap:5px}
.resources b{font-size:17px;line-height:20px}
.resources div:first-child b{color:#70ccff}
.resources div:last-child b{color:#79f3ff}
aside .life{margin:10px 0}
.magic{display:block;width:100%;margin-top:9px;background:#211639;border-color:#a476c9}
.magic em{background:linear-gradient(#9256cb,#4b2981)}
.magic:enabled{box-shadow:0 0 15px #d07ffe;border-color:white;color:white}
.result{text-align:center}
output{position:absolute;left:10%;top:0;color:white;text-shadow:0 1px 3px #080925,0 1px 9px #fc6437;font:bold 26px Georgia;animation:rise .85s ease-out forwards}
@keyframes rise{to{transform:translateY(-52px);opacity:0}}
.lunge{animation:hit .32s ease-out}
@keyframes hit{35%{transform:translateY(14px) scale(1.17);filter:brightness(1.7)}}
aside{background:#05091afc}
footer{margin:1.8vh 0 0;font-size:clamp(11px,3.3vw,14px)}
footer nav button{font-size:clamp(11px,3.25vw,14px)}
@media(max-height:730px){
main{width:min(100%,52dvh)}
.arena{padding:5px 9px}.enemy{font-size:15px}.meter{margin:3px 0}.player b{font-size:16px}
footer{margin:10px 0 0;font-size:11px}nav{margin-top:6px}.player{margin:4px 0 9px}
}
@media(max-height:590px){main{width:min(100%,48dvh)}.crest{flex-basis:24%}h1{font-size:14px}.arena{padding:3px 6px}.player{padding:2px}footer{font-size:10px}}
.resources.hit{animation:blow .35s ease-out}
@keyframes blow{25%{transform:translateX(-4px);background:#9b3156}50%{transform:translateX(4px)}75%{transform:translateX(-2px)}}
.vfx{position:absolute;inset:0;width:100%;height:100%;aspect-ratio:auto;pointer-events:none;z-index:1;border:0;border-radius:0;background:transparent}
aside{z-index:3}
output{z-index:2;pointer-events:none}
.select{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.select button:nth-child(5n){background:#6f3245}
header .other{display:flex;align-items:center;text-align:left;font: bold 12px system-ui;width:auto;max-width:69%;border-radius:12px;padding:2px 6px;gap:6px}
.other img{width:42px}
header{min-height:46px}
.progress{display:flex;align-items:center;justify-content:space-evenly;margin:10px auto 0;height:40px;border-top:1px solid #654e3f}
.progress span{color:#9696b0;width:25px;line-height:25px}
.progress .here{background:#ffc968;color:#281533;border-radius:50%;box-shadow:0 0 12px #c48541}
.progress .past{color:#76f0cc}
.live{font-size:clamp(10px,3vw,13px)}
@media(max-height:650px){.live{font-size:10px}.progress{height:32px;margin-top:5px}}
.arena.boss{background:linear-gradient(115deg,#381124f5,#28133af5);border-color:#ffd586}
.boss .portrait{filter:drop-shadow(0 0 9px #f88c35)}
.choosing>header,.choosing>.vista,.choosing>section,.choosing>article{visibility:hidden}
.avatar{display:inline-block;width:38px;height:38px;border:1px solid var(--accent);border-radius:50%;background:var(--hero) 50% 14%/180% auto}
.magic .avatar{position:absolute;left:3px;top:1px}
.magic b{display:inline-block;margin:0 7px;padding:2px 6px;border-radius:12px;background:#170f28;color:#c7bcd7}
.magic:enabled b{background:#ffde91;color:#35132b;box-shadow:0 0 9px #ffb64388}
.magic{padding-left:43px;color:#fff4de;border-color:var(--accent)}
.magic em{background:linear-gradient(105deg,var(--glow),#302755)}
.magic:enabled{box-shadow:0 0 15px var(--glow)}
.frozen .arena{border-color:#92eaff;box-shadow:inset 0 0 30px #39afff70,0 0 13px #5fb6ff}
.frozen .portrait{filter:grayscale(.8) sepia(1) hue-rotate(155deg) saturate(3)}
.frozen .intent{color:#a7f2ff}
.cutin{position:absolute;inset:0;z-index:2;pointer-events:none;background:#0205168f;display:grid;align-items:center;animation:cinema .55s ease both}
.banner{position:relative;transform:rotate(-6deg);margin:0 -6%;padding:0 9%;height:clamp(148px,26dvh,244px);display:flex;flex-direction:column;justify-content:center;align-items:end;background:linear-gradient(90deg,transparent 28%,#070b20e6 62%,#070b20),var(--hero) left 16%/74% auto no-repeat;border-block:2px solid var(--accent);box-shadow:0 0 55px var(--glow);text-shadow:0 2px 6px black}
.banner span{color:var(--accent);font-size:16px;letter-spacing:3px}
.banner strong{font:bold clamp(20px,6vw,32px) Georgia;color:#fff1ca}
@keyframes cinema{0%{transform:translateX(-65%);opacity:0}24%,76%{opacity:1;transform:translateX(0)}100%{transform:translateX(55%);opacity:0}}
.taken{padding:9px 0;border-bottom:1px solid #424765;font-size:13px}
.taken strong{color:#ffe8a2}
.cave:before{height:62%;background:linear-gradient(#04092094,transparent 32%,transparent 56%,#090c20 98%),url('../../../art/dungeon/caves.webp?inline') center 21%/cover}
.cave .portrait{max-height:19dvh;width:100%}
article.series{--fire:#ffc443}
article.series:before{display:none}
article.series.hot{--fire:#ff702b;box-shadow:0 0 17px var(--fire)}
article.series.maxed{--fire:#d675ff}
.fuse{position:absolute;top:-8px;left:4%;width:92%;height:5px;border-radius:8px;background:#321e36;pointer-events:none;z-index:2}
.fuse span{display:block;height:100%;border-radius:inherit;background:linear-gradient(#fff9bf,var(--fire));box-shadow:0 0 8px var(--fire);transform-origin:left}
.fuse strong{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-width:45px;padding:0 6px;text-align:center;background:#201333;color:#fff3d0;border:1px solid var(--fire);box-shadow:0 0 7px var(--fire);border-radius:14px;font:bold 14px/17px Georgia}
@media(prefers-reduced-motion:no-preference){
 .animated .fuse strong{animation:popSeries .27s ease-out}
 .animated.hot.series{animation:flareSeries .8s ease-in-out alternate infinite}
}
@keyframes popSeries{40%{transform:translate(-50%,-50%) scale(1.32)}}
@keyframes flareSeries{to{box-shadow:0 0 27px 3px var(--fire)}}
.cave .vista i{background:#e1ffd0;box-shadow:0 0 4px 2px #a9ff7d,0 0 16px 6px #31ffb7}
.cave .arena:not(.boss):not(.danger){background:linear-gradient(115deg,#052d30f5,#14102bf5);border-color:#86e7c4}
.cave article{background:linear-gradient(150deg,#a4ffd4,#3a7b70,#bc87e7,#6ce9c8)}
.rule{position:absolute;top:6px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#071824e6;border:1px solid #81e8ba;border-radius:18px;color:#ccffe1;padding:4px 12px;font-size:12px}
.deal{padding:14px 6px;border:1px solid #b88bfa;border-radius:16px;background:linear-gradient(120deg,#433078,#141234);line-height:1.6}.deal strong,.deal small{color:#dfc1ff}
.chamber{background:radial-gradient(ellipse at top,#204d56dd,#070b1cf7)}
.chamber>div{text-align:center;border-color:#8ef7ce;background:linear-gradient(#103a3c,#0c1329);box-shadow:0 0 46px #45ffc535}
.chamber h2{margin-top:16px;font-size:25px}
.chamber button:disabled{opacity:.4}
.route{width:100%;color:#b3ffe1}
aside h3{font:17px Georgia;margin:14px 0 8px}
@media(max-height:735px){.rule{display:none}.cave .live{font-size:10px}}
</style>
