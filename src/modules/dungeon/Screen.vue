<script setup lang="ts">
import type {JourneyHost} from './contract'
import {battleClock} from './battleClock'
import Gate from './Gate.vue'
import BattleHUD from './BattleHUD.vue'
import Chamber from './Chamber.vue'
import {renderer} from './renderer'
import {animations} from './animations'
import {boardInput} from './boardInput'
import {refresh,secured,checkpoint} from './progress'
import {currentTime} from '../../core/live-clock'

import HealthBar from './HealthBar.vue'
import PerkChoice from './PerkChoice.vue'
import {owned,value} from './perks'
import CompanionPicker from './CompanionPicker.vue'
import {companions,demoRoster,type Companion} from './companions'
import {spiderFaces} from './spiderFaces'
import {biomes,layout,helper,rules} from './floors'
import {capacity,factor,startMove,seriesTime,room,visit,advance,begin,draft,choose,ultimate,cost,damage,foes,resolveWave,alive,switchTarget,type Battle} from "./battle"
import {computed,onMounted,onUnmounted,ref} from 'vue'
import {board,hint,play,type Gem,type Wave} from './index'
import {stage} from './effects'
import {arrival} from './volley'
import {portraits} from "./portraits"
import {sprites,jewel} from './jewels'
const canvas=ref<HTMLCanvasElement>(),size=ref(7),score=ref(0),combo=ref(0),moves=ref(0)
const menu=ref(false),busy=ref(false),message=ref(''),motion=ref(true)
let state=layout(0,43), cells=state.cells, art:ReturnType<typeof sprites>, ctx:CanvasRenderingContext2D
let frame=0,clock=0,seed=42,guide:number[]=[]
let fx:Wave|undefined,burst=0,chain=0
const N=()=>state.n
const {background,obstacles,effects,illuminate,x,y,unit}=renderer(N)
function draw(g:Gem,i:number,t:number,dx=0,dy=0,scale=1){
 jewel(ctx,art,g,x(i)+dx,y(i)+dy,unit()*scale,t)
}
const {tween,hold,fall,render}=animations(()=>motion.value,()=>cells,()=>clock,y,unit,draw)
const props=defineProps<{available:Companion[],host:JourneyHost,sandbox?:boolean}>()
const {input,down,swipe}=boardInput(()=>canvas.value!,unit,x,y,N,
 ()=>firstPick.value||busy.value||menu.value||mode.value==='ready'||ended.value,
 ()=>{restartHint();message.value=''},move)
const choices=computed(()=>[...demoRoster.filter(id=>props.available.includes(id)),'solo' as const])
const chosen=ref<Companion>(choices.value[0])
const hero=computed(()=>companions[mode.value==='fight'?fight.value.hero:chosen.value])
const cinematic=ref(false)
const mode=ref<'ready'|'fight'|'training'>('ready')
const fight=ref<Battle>(begin()),floor=computed(()=>foes[fight.value.round])

const now=ref(currentTime())
const safeLoot=computed(()=>secured(fight.value))
const profile=ref(props.host.profile)
const warning=ref(props.host.warning??'')
const conflict=ref(false),pending=ref(false)
let lastSave=0
const due=()=>currentTime()-lastSave>=1000
function failed(e:unknown){
 conflict.value=true
 warning.value=e instanceof Error?e.message:'Ошибка сохранения'
}
const battleTime=battleClock()
const gate=ref(!!profile.value.run||!props.available.length)
const journey=ref(false)
const shown=computed(()=>refresh(profile.value,now.value))
const launchReady=ref(false)
function record(f=fight.value,b=state,abandonRun=false){
 if(!journey.value||!profile.value.run)return
 if(pending.value||conflict.value)return
 const run={fight:f,board:b}
 const at=currentTime()
 const next=checkpoint(profile.value,run,at,abandonRun)
 try{
  const result=props.host.record(next,run,abandonRun,at)
  profile.value=next
  warning.value=props.host.warning??''
  lastSave=at
  if(result){
   pending.value=true
   result.then(p=>profile.value=p).catch(failed).finally(()=>pending.value=false)
  }
 }catch(e){failed(e)}
}
function stable(){
 if(!busy.value&&!locked)record()
}
async function startPaid(n:number,fee:number){
 if(!gate.value||!launchReady.value||busy.value||profile.value.run||pending.value)return
 pending.value=true
 try{
  profile.value=await props.host.start(chosen.value,n,fee)
  warning.value=props.host.warning??''
  now.value=currentTime()
  restore()
 }catch(e){warning.value=e instanceof Error?e.message:'Не удалось войти'}
 finally{pending.value=false}
}
function updateProfile(p:JourneyHost['profile']){profile.value=p}
function depart(){
 if(pending.value||busy.value)return
 if(mode.value==='fight')stable()
 if(!conflict.value&&!pending.value)props.host.close()
}
function restore(){
 const run=profile.value.run
 if(!gate.value||!launchReady.value||!run)return
 chosen.value=run.fight.hero
 fight.value={...run.fight}
 state=run.board;cells=state.cells;size.value=state.n
 stones=state.rocks;chest=fight.value.chest
 guide=[];input.selected=-1;input.drag=undefined;fx=undefined;visual.clear()
 action.value=impact.value=message.value=''
 combo.value=moves.value=score.value=0
 firstPick.value=menu.value=abandon.value=false
 battleTime.reset();locked=false;restartHint()
 journey.value=true;gate.value=false;mode.value='fight'
}
function leave(){
 if(busy.value)return
 if(journey.value)record(fight.value,state,true)
 pick()
}
const route=ref(1)
const nest=computed(()=>mode.value==='fight'&&fight.value.round>=20)
const cave=computed(()=>mode.value==='fight'&&fight.value.round>=10)
const boost=computed(()=>factor(fight.value.streak))
const rule=computed(()=>{
 const f=fight.value
 if(f.hero==='solo'&&f.rule==='eclipse')return {...rules.eclipse,tip:'Броня от щитов вдвое слабее.'}
 return f.rule?rules[f.rule]:null
})
const encounter=computed(()=>room(fight.value))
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
 if(firstPick.value){firstPick.value=false;battleTime.reset()}
 else void launch(true)
}
const other=computed(()=>fight.value.targetAdd?floor.value:helper)
const otherSeconds=computed(()=>Math.ceil((other.value.period-(fight.value.targetAdd?fight.value.elapsed:fight.value.addTime))/100)/10)
const stock=computed(()=>Math.floor(fight.value.charge/cost))
const limit=computed(()=>capacity(fight.value))
const full=computed(()=>stock.value>=limit.value)
const progress=computed(()=>fight.value.charge%cost)
const note=computed(()=>{
 const s=fight.value
 if(s.hero==='solo'&&s.round===6)return hero.value.detail
 if(s.rule==='venom'&&s.enemy)return (floor.value.limit?'Осталось '+Math.ceil(s.remaining/1000)+' с · ':'')+(s.venom?'Яд +8 · Собери сердца!':'Каждый второй удар отравляет')
 if(s.rule==='shell'&&s.enemy)return 'Панцирь '+s.ward+'/16 · Кирки снимают защиту'
 if(floor.value.limit&&s.rule)return 'Осталось '+Math.ceil(s.remaining/1000)+' с · '+rules[s.rule].name+(s.rule==='spores'?' +'+s.spores:'')
 if(floor.value.guard&&s.rule)return 'Щит '+s.ward+' · '+rules[s.rule].name+(s.rule==='spores'?' +'+s.spores:'')
 if(s.rule==='spores')return 'Споры '+s.spores+'/5 · Сердца очищают споры'
 if(s.enemy&&s.add)return 'Коснись второго врага сверху для смены цели'
 if(s.chest)return 'Ряд на сундуке +20 · Украдено '+s.stolen+' золота'
 if(cave.value&&s.rule&&!floor.value.limit)return rule.value!.tip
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
const action=ref('')
const impact=ref(''),eventId=ref(0)
const layer=ref<HTMLCanvasElement>()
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
 const turn=battleTime.advance(t,fight.value,active.value&&!locked,busy.value)
 if(!turn)return
 if(turn==='pause'){pause();return}
 const {next,struck}=turn
 if(!next.hp){input.drag=undefined;input.selected=-1}
 if(struck)report(next)
 else fight.value=next
 if(journey.value&&(!next.hp||struck||due()))record()
}
function pick(){
 if(busy.value)return
 gate.value=journey.value;journey.value=false;now.value=currentTime()
 mode.value='ready';menu.value=false;battleTime.reset();impact.value=''
 firstPick.value=false;abandon.value=false;fight.value=begin(0,chosen.value)
 restartHint();visual?.clear()
}
function pause(){
 stable()
 restartHint()
 input.drag=undefined;input.selected=-1;battleTime.reset();menu.value=true
}
function resume(){abandon.value=false;battleTime.reset();menu.value=false}
async function blast(){
 if(!active.value||busy.value)return
 input.drag=undefined;input.selected=-1;guide=[]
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
 if(charged&&!next&&round===6&&chosen.value!=='solo')fight.value.charge=3*cost
 impact.value='';mode.value='fight';locked=true
 await reset(floor.value.n)
 battleTime.reset();locked=false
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
 if(busy.value||input.drag||menu.value||visibilityHost?.hidden||!(mode.value==='training'||active.value)){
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
 if(menu.value||mode.value==='ready'){frame=requestAnimationFrame(paint);return}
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
 if(fx&&t-burst>=520)fx=undefined
 if(fx&&motion.value)effects(p,fx,(t-burst)/520,chain)
 frame=requestAnimationFrame(paint)
}
async function move(a:number,b:number,dx=0,dy=0){
 input.drag=undefined;input.selected=-1;guide=[];message.value='';busy.value=true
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
function help(){
 input.selected=-1;guide=hint(state)??[];message.value='Поменяй местами выделенную пару'
}
async function reset(n:number,demo=false){
 restartHint();visual?.clear()
 menu.value=false;busy.value=true;input.selected=-1;input.drag=undefined;guide=[];fx=undefined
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
const spiders=spiderFaces()
const faces=computed(()=>nest.value?spiders:cave.value?mushrooms.value:mines.value)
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
<main :class="[chosen,{cave,nest,choosing:mode==='ready',frozen:mode==='fight'&&fight.freeze>0}]">
 <aside v-if="conflict" style="z-index:50"><div>{{warning}}. Открой игру заново, чтобы продолжить с последней записи.<button v-if="!sandbox" @click="host.close()">В окрестности</button></div></aside>
 <aside v-if="pending" style="z-index:49"><div>Сохранение…</div></aside>
 <Gate v-if="gate&&mode==='ready'" :ready="launchReady" :profile="shown" :hero="chosen" :now="now" :warning="warning" @back="gate=false" @go="startPaid" @resume="restore" :game="!sandbox" @close="depart"><slot name="supply" :profile="profile" :update="updateProfile"/></Gate>
 <CompanionPicker v-else-if="mode==='ready'&&choices.length" :options="choices" :selected="chosen" @choose="chosen=$event" @enter="now=currentTime();gate=true">
  <slot name="tools" :solo="chosen==='solo'" :launch="launch" :practice="practice" :pause="pause"/>
  <button v-if="!sandbox" @click="depart">В окрестности</button>
 </CompanionPicker>
 <img hidden ref="fungi" src="../../../art/dungeon/fungi.webp?inline" alt="">
 <img hidden ref="sheet" src="../../../art/dungeon/goblins.webp?inline" alt="">
 <img hidden ref="atlas" src="../../../art/dungeon/tokens.webp?inline" alt="">
 <header><button aria-label="Правила и настройки" @click="pause">{{mode==='fight'?'II':'☰'}}</button>
 <button class="other" v-if="mode==='fight'&&fight.enemy&&fight.add" :disabled="busy" @click="aim">
 <img :src="faces[other.face]" alt=""><span>{{fight.round+1}} · {{other.name}} · {{fight.targetAdd?fight.enemy:fight.add}} HP<br>Удар {{fight.targetAdd?damage(fight):helper.hits[0]}} · {{otherSeconds.toFixed(1)}} с ⇄</span></button>
 <div v-else><small>{{mode==='training'?'ТРЕНИРОВКА':'ЭТАЖ '+(fight.round+1)+' / '+foes.length}}</small><h1>{{biomes[Math.floor(fight.round/10)]}}</h1></div>
 <button aria-label="Подсказка" :disabled="busy||mode==='ready'||ended" @click="help">?</button></header>
 <BattleHUD :fight="fight" :training="mode==='training'" :motion="motion" :faces="faces"
  :impact="impact" :event-id="eventId" :score="score" :combo="combo" :moves="moves"/>
 <article :class="{series:mode==='fight'&&fight.streak,hot:boost>=2,maxed:boost===3,animated:motion}">
 <div v-if="mode==='fight'&&fight.streak" class="fuse">
  <span :style="{transform:'scaleX('+fight.streakMs/seriesTime(fight)+')'}"></span>
  <strong :key="fight.streak">×{{String(boost).replace('.',',')}}</strong>
 </div>
 <canvas ref="canvas" width="700" height="700" aria-label="Поле три в ряд" @pointerdown="down" @pointermove="swipe" @pointerup="swipe($event); input.drag=undefined" @pointercancel="input.drag=undefined"></canvas></article>
 <footer v-if="mode==='training'"><span>{{message||'Собери три фишки в ряд пальцем'}}</span>
 <nav><button :disabled="busy" @click="practice(size,true)">✦ Спецфишки</button><button :disabled="busy" @click="practice(size)">Новое поле</button>
 <button :disabled="busy" @click="launch()">В бой</button></nav></footer>

 <footer v-else-if="mode==='fight'" class="live">{{message||(busy&&action?action:busy&&combo>1?'Каскад ×'+combo:note)}}
 <div v-if="fight.hero==='solo'" class="solo-note">Без героини · 4 урона за меч · Без ульты</div>
 <div v-else-if="fight.round<6" class="progress"><div class="avatar" :aria-label="hero.name"></div><span v-for="(_,i) in foes.slice(0,10)" :key="i" :class="{past:i<fight.round,here:i===fight.round}">{{i+1}}</span></div>
 <button v-else class="magic"  :disabled="busy||fight.charge<cost" @click="blast"><em :style="{width:full?'100%':progress/cost*100+'%'}"></em><span class="avatar"></span><span>{{hero.power}}</span><b>×{{stock}}/{{limit}}</b><span v-if="full">МАКС</span><span v-else>{{progress}} / {{cost}}</span></button></footer>
 <div v-if="cinematic" class="cutin"><div class="banner"><span>{{hero.name}}</span><strong>{{hero.power}}</strong></div></div>
 <canvas ref="layer"  class="vfx" aria-hidden="true"></canvas>
 <PerkChoice v-if="cards.length&&!menu" :cards="cards" :motion="motion" :hero="hero.name" :floor="fight.round+(firstPick?1:2)" :ranks="fight.perks" @take="take"/>
 <Chamber v-if="ended&&!menu&&encounter>=0" :fight="fight" :encounter="encounter" :motion="motion"
  :stock="stock" :limit="limit" :full="full" :progress="progress" @collect="collect"/>
 <aside v-else-if="ended&&!menu&&!cards.length"><div class="result">
 <small>ЭТАЖ {{fight.round+1}} / {{foes.length}}</small>
 <h2>{{!fight.remaining?'Время вышло':!fight.hp?'Спуск окончен':fight.round===foes.length-1?'Логово зачищено!':'Победа!'}}</h2>
 <HealthBar :hp="fight.hp" :motion="motion"/>
 <p v-if="journey">Сохранено · {{safeLoot.gold}} золота · {{safeLoot.ore}} руды</p>
 <p v-else>Тренировка · {{fight.gold}} золота · {{fight.ore}} руды</p>
 <p v-if="journey&&!fight.hp">Потеряно на этаже · {{fight.gold-safeLoot.gold}} золота · {{fight.ore-safeLoot.ore}} руды</p>
 <template v-if="fight.hp&&fight.round<foes.length-1">
 <p v-if="fight.round===9">Открыты Грибные пещеры</p>
 <p>Дальше — {{foes[fight.round+1].name}}. {{fight.hero==='solo'&&fight.round===5?hero.detail:foes[fight.round+1].tip}}</p>
 <button @click="launch(true)">Следующий бой</button></template>
 <button v-else-if="!journey" @click="launch(false,0,false,fight.lab)">Новый спуск</button>
 <button v-if="!fight.hp||fight.round===foes.length-1" @click="pick">{{journey?'К карте глубин':'Выбор героини'}}</button>
 </div></aside>
 <aside v-if="abandon"><div>
 <h2>Завершить забег?</h2>
 <template v-if="journey">
 <p>{{sandbox?'В хранилище':'В инвентарь'}} · {{safeLoot.gold}} золота · {{safeLoot.ore}} руды</p>
 <p>Потеряете · {{fight.gold-safeLoot.gold}} золота · {{fight.ore-safeLoot.ore}} руды</p>
 </template>
 <p>Усиления сбросятся. Продолжить этот забег будет нельзя.</p>
 <button @click="resume">Вернуться в бой</button>
 <button @click="leave">Завершить забег</button>
 </div></aside>
 <aside v-else-if="menu" @click.self="resume"><div>
 <h2>{{mode==='fight'?'Пауза':'Подземелье · V1.1'}}</h2>
 <template v-if="mode==='fight'">
 <strong>{{hero.name}} · {{journey?'Обычный спуск':fight.lab?'Испытание усилений':'Тренировка'}}</strong>
 <p v-if="journey">При гибели и выходе сохраняется добыча пройденных этажей за вычетом покупок.</p>
 <p v-if="journey">{{warning||'Забег сохранён. Можно закрыть игру.'}}</p>
 <p v-if="!taken.length">{{fight.lab?'Выбор перед каждым этажом':'Первое усиление после 5-го этажа'}}</p>
 <div v-for="p in taken" :key="p.id" class="taken"><strong>{{p.title}} · {{['','I','II','III'][fight.perks[p.id]!]}}</strong><br>{{p.condition}} · {{value(fight.perks,p.id)}} {{p.unit}}</div>
 <p v-if="rule">{{rule.name}} · {{rule.tip}}</p>
 <p>Этаж {{fight.round+1}} · {{floor.name}}. {{fight.hero==='solo'&&fight.round===6?hero.detail:floor.tip}} {{fight.hero==='solo'?'Здоровье сохраняется':'Здоровье и заряд сохраняются'}}, щит сбрасывается.</p></template>
 <template v-else-if="sandbox"><p>Тренировка · без оплаты и рекордов</p>
 <button class="route" @click="route=route%999+1">Маршрут №{{route}} · сменить ↻</button>
 <template v-for="(name,k) in biomes" :key="name">
 <h3>{{name}}</h3>
 <div class="select"><button v-for="j in 10" :key="j" :disabled="busy" @click="launch(false,10*k+j-1)">{{10*k+j}}</button></div>
 </template></template>
 <p>Сделай следующий удачный ход за {{seriesTime(fight)/1000}} с. Серия усиливает мечи, золото и руду до ×3. Время анимаций не считается.</p>
 <p>Три меча наносят {{hero.sword*3}} урона, три щита дают 6 брони, три сердца лечат на 3 HP. Базовый предел брони — 30. Враг атакует по таймеру. Во время каскада отсчёт стоит.</p>
 <p v-if="fight.hero==='solo'">{{hero.passive}} {{hero.detail}}</p>
 <p v-else>{{hero.name}} · {{hero.passive}} {{hero.power}} с 7-го этажа за каждые 9 зарядов. Запас до 5 ульт. «Резерв магии» повышает лимит до 6, 7 или 8. Лишний заряд сгорает. Одно нажатие расходует одну ульту. {{hero.detail}}</p>
 <p>Через 5 секунд без хода подсветится пара. Кнопка «?» покажет её сразу. Фишка в камне участвует в рядах, но двигать её нельзя. Четвёрка создаёт луч, пятёрка очищает цвет, угол даёт взрыв, буква Т — крест.</p>
 <label><input type="checkbox" v-model="motion"> Анимации и вспышки</label>
 <template v-if="sandbox&&mode!=='fight'"><p>Начать тренировку на поле</p>
 <nav><button v-for="n in [5,6,7,8]" :key="n" @click="practice(n)">{{n}}×{{n}}</button></nav></template>
 <button @click="resume">Продолжить</button>
 <button v-if="!sandbox&&journey" :disabled="busy" @click="depart">Сохранить и выйти</button>
 <button v-if="mode==='fight'" :disabled="busy" @click="abandon=true">Прервать забег</button>
 <button v-if="mode==='training'" :disabled="busy" @click="pick">Выбор героини</button>
 </div></aside>
</main>
</template>
<style src="./screen.css"></style>
