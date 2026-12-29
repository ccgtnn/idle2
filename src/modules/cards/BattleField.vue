<script setup lang="ts">
import {computed,ref,shallowRef,onBeforeUnmount,nextTick} from 'vue'
import {catalog} from './catalog'
import {training,trainingOpponentSteps} from './scenario'
import {dispatch} from './engine'
import {aims,attackTargets,sameTarget,unitAt} from './targets'
import {portrait,arenaArt} from './art'
import {arenaMeta} from './arena'
import {eventText,targetKey,gestureDirection} from './presentation'
import {slots,type Command,type HeroStars,type Settings,type Slot,type Target,type Card,type BattleStep,type Side} from './model'
import CardView from './CardView.vue'
import UnitToken from './UnitToken.vue'

const props=defineProps<{roster:readonly HeroStars[];settings:Settings}>()
const emit=defineEmits<{back:[]}>()
const state=shallowRef(training(props.roster)),selectedHand=ref<number|null>(null),attacker=ref<Slot|null>(null),placement=ref<Slot|null>(null),message=ref(''),inspected=ref<Card|null>(null),confirm=ref(false)
const shell=ref<HTMLElement|null>(null),historyOpen=ref(false),busy=ref(false),history=ref<string[]>([])
const theme=computed(()=>arenaMeta(props.settings.arena))
const player=computed(()=>state.value.sides[0]),enemy=computed(()=>state.value.sides[1])
const heroArt=computed(()=> 'cel')
const chosen=computed(()=>{const h=player.value.hand.find(h=>h.uid===selectedHand.value);return h?catalog[h.card]:null})
const legal=computed<Target[]>(()=>attacker.value!==null?attackTargets(catalog,state.value,0,attacker.value):chosen.value?.aim?aims(state.value,0,chosen.value.aim):[])
const active=computed(()=>!busy.value&&state.value.active===0&&state.value.winner===null)
const hint=computed(()=>message.value||(busy.value?(state.value.active===1?'Ход ордена':'Розыгрыш…'):attacker.value!==null?'Выберите цель атаки':chosen.value?.type==='unit'&&placement.value===null?'Выберите свободную ячейку':chosen.value?'Выберите цель':'Ход '+Math.ceil(state.value.turn/2)+' · Ваш ход'))
const ready=(slot:Slot)=>attackTargets(catalog,state.value,0,slot).length>0
const rows=[[0,1,2,3],[4,5,6,7]] as const
function clear(){selectedHand.value=null;attacker.value=null;placement.value=null;message.value=''}
function isTarget(t:Target){return active.value&&legal.value.some(a=>sameTarget(a,t))&&(attacker.value!==null||chosen.value?.type==='spell'||placement.value!==null)}
function selectHand(uid:number,toggle=true){
 if(!active.value)return false
 if(toggle&&selectedHand.value===uid){clear();return false}
 const h=player.value.hand.find(h=>h.uid===uid);if(!h)return false
 clear()
 const card=catalog[h.card]
 if(card.mana>player.value.mana){inspected.value=card;message.value='Недостаточно маны';return false}
 if(card.type==='unit'&&player.value.board.every(Boolean)){message.value='Поле заполнено';return false}
 if(card.type==='spell'&&!aims(state.value,0,card.aim).length){inspected.value=card;message.value='Нет допустимой цели';return false}
 selectedHand.value=uid;return true
}
function play(target?:Target){
 if(selectedHand.value===null)return
 perform({kind:'play',side:0,hand:selectedHand.value,slot:placement.value??undefined,target})
}
function own(slot:Slot){
 if(!active.value)return
 const u=player.value.board[slot]
 if(chosen.value?.type==='unit'&&!u){
  placement.value=slot;message.value=''
  if(!chosen.value.aim||legal.value.length===0)play()
  return
 }
 if(u){clear();if(ready(slot))attacker.value=slot;else inspected.value=catalog[u.card]}
}
function target(t:Target){
 if(!active.value)return
 if(isTarget(t)){if(attacker.value!==null)perform({kind:'attack',side:0,slot:attacker.value,target:t});else play(t)}
 else if(t.kind==='unit'){const u=unitAt(state.value,t);if(u)inspected.value=catalog[u.card]}
}

// Geometry is read only at interaction/presentation boundaries. All rules are delegated to dispatch.
interface Point {x:number;y:number;size:number}
function zone(key:string){return shell.value?.querySelector<HTMLElement>('[data-zone="'+key+'"]')??null}
function point(key:string):Point|null{
 const r=shell.value?.getBoundingClientRect(),v=zone(key)?.getBoundingClientRect()
 if(!r||!v)return null
 return {x:v.left+v.width/2-r.left,y:v.top+v.height/2-r.top,size:Math.min(v.width,v.height)}
}
function contains(key:string,x:number,y:number){
 const b=zone(key)?.getBoundingClientRect()
 return !!b&&x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom
}

type Source={kind:'card';uid:number}|{kind:'unit';side:Side;slot:Slot}|{kind:'target';target:Target}
interface Hold {id:number;source:Source;x:number;y:number;button:HTMLElement;mode:'pending'|'drag'|'scroll';origin:Point}
let held:Hold|null=null,holdTimer:ReturnType<typeof setTimeout>|null=null,blockClick=false
const drag=ref<{source:Source;origin:Point;at:Point}|null>(null)
function stopTimer(){if(holdTimer!==null){clearTimeout(holdTimer);holdTimer=null}}
function inspectSource(source:Source){
 if(source.kind==='target')return
 const id=source.kind==='card'?player.value.hand.find(h=>h.uid===source.uid)?.card:state.value.sides[source.side].board[source.slot]?.card
 if(id)inspected.value=catalog[id]
}
function startGesture(e:PointerEvent,source:Source){
 if(!active.value||held||e.button!==0)return
 const button=e.currentTarget as HTMLElement,r=button.getBoundingClientRect(),s=shell.value!.getBoundingClientRect()
 held={id:e.pointerId,source,x:e.clientX,y:e.clientY,button,mode:'pending',origin:{x:r.left+r.width/2-s.left,y:r.top+r.height/2-s.top,size:r.width}}
 if(source.kind==='target'||source.kind==='unit'&&!state.value.sides[source.side].board[source.slot])return
 holdTimer=setTimeout(()=>{
  if(held?.mode==='pending'){blockClick=true;inspectSource(held.source);held=null}
 },430)
}
function moveGesture(e:PointerEvent){
 if(!held||held.id!==e.pointerId||held.mode==='scroll')return
 if(held.mode==='pending'){
  const g=gestureDirection(held.source.kind==='card'?'card':'unit',e.clientX-held.x,e.clientY-held.y)
  if(g==='pending')return
  stopTimer();blockClick=true
  if(g==='scroll'){held.mode='scroll';return}
  const src=held.source
  if(src.kind==='card'){if(!selectHand(src.uid,false)){held.mode='scroll';return}}
  else{
   if(src.kind==='target'||src.side!==0||!ready(src.slot)){held.mode='scroll';return}
   clear();attacker.value=src.slot
  }
  held.mode='drag'
  try{held.button.setPointerCapture(e.pointerId)}catch{/* pointer may have been cancelled */}
 }
 if(held.mode==='drag'){
  if(e.cancelable)e.preventDefault()
  const r=shell.value!.getBoundingClientRect()
  drag.value={source:held.source,origin:held.origin,at:{x:e.clientX-r.left,y:e.clientY-r.top,size:held.origin.size}}
 }
}
function finishGesture(e:PointerEvent){
 if(!held||held.id!==e.pointerId)return
 const was=held;held=null;stopTimer();drag.value=null
 if(was.mode==='pending'&&e.pointerType==='touch'){
  // A tap immediately after a drag may not synthesize a browser click.
  // Resolve the tap once on pointerup, without also accepting its eventual click.
  blockClick=true
  if(e.cancelable)e.preventDefault()
  const src=was.source
  if(src.kind==='card')selectHand(src.uid)
  else if(src.kind==='target')target(src.target)
  else if(src.side===0)own(src.slot)
  else target({kind:'unit',side:1,slot:src.slot})
  return
 }
 if(was.mode!=='drag')return
 blockClick=true
 if(chosen.value?.type==='unit'){
  const open=slots.find(s=>!player.value.board[s]&&contains('unit-0-'+s,e.clientX,e.clientY))
  if(open!==undefined){own(open);return}
 }
 const t=legal.value.find(t=>isTarget(t)&&contains(targetKey(t),e.clientX,e.clientY))
 if(t){target(t);return}
 message.value='Выберите подсвеченную цель'
}
function cancelGesture(){
 if(held?.mode==='drag')clear()
 held=null;stopTimer();drag.value=null
}
function resetClick(){blockClick=false}
function suppress(e:MouseEvent){if(blockClick){blockClick=false;e.preventDefault();e.stopPropagation()}}
const arrowStyle=computed(()=>{
 const d=drag.value;if(!d||d.source.kind==='card'&&chosen.value?.type==='unit')return null
 const dx=d.at.x-d.origin.x,dy=d.at.y-d.origin.y
 return {left:d.origin.x+'px',top:d.origin.y+'px',width:Math.hypot(dx,dy)+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'}
})
const draggedCard=computed(()=>drag.value?.source.kind==='card'?chosen.value:null)

// A bounded, cancelable presentation queue. The engine's snapshots are authoritative.
type Fx={id:number;kind:'hit'|'freeze'|'summon'|'death'|'bounce'|'buff';point:Point;text?:string;art?:string;armor?:boolean}
const fx=shallowRef<Fx[]>([]),motion=shallowRef<{key:string;dx:number;dy:number}|null>(null)
let epoch=0,fxId=0
const wait=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms))
function appendHistory(step:BattleStep){
 history.value=[...history.value,...step.after.events.map(e=>eventText(catalog,step.before,step.after,e))].slice(-100)
}
function visuals(step:BattleStep):Fx[]{
 const list:Fx[]=[]
 for(const e of step.after.events){
  if(!e.target)continue
  const p=point(targetKey(e.target));if(!p)continue
  const id=++fxId
  if(e.type==='damage'){
   const absorbed=e.absorbed??0,hp=(e.amount??0)-absorbed
   if(hp>0)list.push({id,kind:'hit',point:p,text:'−'+hp})
   if(absorbed>0)list.push({id:++fxId,kind:'hit',point:{...p,y:p.y-p.size*.28},text:'−'+absorbed,armor:true})
  }else if(e.type==='freeze'||e.type==='summon'||e.type==='bounce'||e.type==='death'){
   list.push({id,kind:e.type,point:p,art:e.card?catalog[e.card]?.art:undefined})
  }
 }
 return list
}
async function present(step:BattleStep,ticket:number){
 if(ticket!==epoch)return
 const animate=props.settings.animations
 if(animate&&step.command.kind==='attack'){
  const key='unit-'+step.command.side+'-'+step.command.slot,a=point(key),b=point(targetKey(step.command.target))
  if(a&&b){motion.value={key,dx:(b.x-a.x)*.83,dy:(b.y-a.y)*.83};await wait(240)}
 }
 if(ticket!==epoch)return
 // Measure old slot positions, including units about to die. Slots never move.
 fx.value=animate?visuals(step):[]
 state.value=step.after;appendHistory(step);motion.value=null
 if(animate&&fx.value.length){await nextTick();await wait(360)}
 if(ticket===epoch)fx.value=[]
}
async function perform(command:Command){
 if(!active.value)return
 const r=dispatch(catalog,state.value,command)
 if(!r.ok){message.value=r.reason;return}
 clear();busy.value=true
 const ticket=++epoch
 await present({before:state.value,after:r.state,command},ticket)
 if(ticket!==epoch)return
 if(command.kind==='end'){
  for(const step of trainingOpponentSteps(state.value)){
   if(ticket!==epoch)break
   await present(step,ticket)
  }
 }
 if(ticket===epoch)busy.value=false
}
function end(){confirm.value=false;perform({kind:'end',side:0})}
function restart(){
 epoch++;cancelGesture();fx.value=[];motion.value=null;busy.value=false;history.value=[];historyOpen.value=false;inspected.value=null;confirm.value=false;state.value=training(props.roster);clear()
}
onBeforeUnmount(()=>{epoch++;stopTimer();held=null})
function motionStyle(t:Target){const m=motion.value;return m?.key===targetKey(t)?{'--dx':m.dx+'px','--dy':m.dy+'px'}:undefined}
function fanStyle(i:number,count:number){
 const j=(i%5)-(Math.min(5,count)-1)/2
 return {'--fan-turn':(j*3)+'deg','--fan-shift':(j*j*.55)+'cqw'}
}
</script>
<template>
 <section class="screen battle-screen">
  <div ref="shell" class="battle-shell" :class="{'busy':busy}" :style="{'--arena-base':theme.base,'--arena-accent':theme.accent}" :data-arena="theme.id" :aria-busy="busy" @pointerdown.capture="resetClick" @pointermove="moveGesture" @pointerup="finishGesture" @pointercancel="cancelGesture" @click.capture="suppress">
   <header class="battle-toolbar">
    <button class="battle-nav" aria-label="В меню" @click="emit('back')">‹</button>
    <div class="battle-caption"><h1>{{theme.name}}</h1><p v-if="settings.hints||message||busy" role="status">{{hint}}</p><p v-else>Ход {{Math.ceil(state.turn/2)}}</p></div>
    <div class="battle-tools"><button v-if="chosen||attacker!==null" class="battle-nav" aria-label="Отмена" @click="clear">×</button><button class="battle-nav" aria-label="История боя" @click="historyOpen=true">☰</button></div>
   </header>
   <div class="fighter enemy-fighter">
    <b class="hero-mana">◆ {{enemy.mana}}/{{enemy.maxMana}}</b>
    <button class="hero-portrait" :class="{targetable:isTarget({kind:'hero',side:1})}" data-zone="hero-1" aria-label="Герой ордена" @pointerdown="startGesture($event,{kind:'target',target:{kind:'hero',side:1}})" @click="target({kind:'hero',side:1})">
     <img :src="portrait('cultist')" alt="" draggable="false"><b class="hero-hp">{{Math.max(0,enemy.health)}}</b><span v-if="enemy.armor" class="hero-armor">{{enemy.armor}}</span>
    </button>
    <span class="fighter-name">Тайный орден<small>{{enemy.hand.length}} карт в руке</small></span>
   </div>
   <div class="battle-board" :style="{backgroundImage:'url('+arenaArt(theme.id)+')'}">
    <div v-for="(row,r) in rows" :key="'e'+r" class="board-row" :data-zone="'row-1-'+r" :class="{rowtarget:isTarget({kind:'row',side:1,row:r as 0|1})}">
     <button v-for="slot in row" :key="slot" class="board-slot" :data-zone="'unit-1-'+slot" :class="{targetable:isTarget({kind:'unit',side:1,slot}),lunging:motion?.key==='unit-1-'+slot}" :style="motionStyle({kind:'unit',side:1,slot})" :aria-label="'Враг '+(slot+1)" @pointerdown="startGesture($event,{kind:'unit',side:1,slot})" @click="target({kind:'unit',side:1,slot})">
      <UnitToken v-if="enemy.board[slot]" :key="enemy.board[slot]!.uid" :unit="enemy.board[slot]!"/><span v-else class="slot-empty"></span>
     </button>
     <button v-if="isTarget({kind:'row',side:1,row:r as 0|1})" class="row-pick" :aria-label="'Выбрать ряд '+(r+1)" @pointerdown="startGesture($event,{kind:'target',target:{kind:'row',side:1,row:r as 0|1}})" @click="target({kind:'row',side:1,row:r as 0|1})">Выбрать ряд</button>
    </div>
    <div class="field-divider" aria-hidden="true"><i></i><span>✦</span><i></i></div>
    <div v-for="(row,r) in rows" :key="'p'+r" class="board-row">
     <button v-for="slot in row" :key="slot" class="board-slot" :data-zone="'unit-0-'+slot" :class="{ready:ready(slot)&&active,chosen:attacker===slot||placement===slot,placeable:chosen?.type==='unit'&&!player.board[slot],lunging:motion?.key==='unit-0-'+slot}" :style="motionStyle({kind:'unit',side:0,slot})" :aria-label="'Ваш отряд '+(slot+1)" @pointerdown="startGesture($event,{kind:'unit',side:0,slot})" @click="own(slot)">
      <UnitToken v-if="player.board[slot]" :key="player.board[slot]!.uid" :unit="player.board[slot]!"/><span v-else class="slot-empty"></span>
     </button>
    </div>
   </div>
   <div class="fighter player-fighter">
    <div class="turn-details"><b class="hero-mana">◆ {{player.mana}}/{{player.maxMana}}</b><small>{{state.active===0?'Ваш ход':'Ход ордена'}} · {{Math.ceil(state.turn/2)}}</small></div>
    <div class="hero-portrait" data-zone="hero-0" aria-label="Ваш герой"><img :src="portrait(heroArt)" alt="" draggable="false"><b class="hero-hp">{{Math.max(0,player.health)}}</b><span v-if="player.armor" class="hero-armor">{{player.armor}}</span></div>
    <button class="gold-button end-turn" :disabled="!active" @click="settings.confirmEnd?confirm=true:end()">Конец хода</button>
   </div>
   <div class="hand" :class="{overflowing:player.hand.length>5}" aria-label="Ваша рука">
    <button v-for="(h,i) in player.hand" :key="h.uid" class="hand-card" :style="fanStyle(i,player.hand.length)" :class="{selected:selectedHand===h.uid,unaffordable:catalog[h.card].mana>player.mana}" :aria-label="catalog[h.card].name" @pointerdown="startGesture($event,{kind:'card',uid:h.uid})" @click="selectHand(h.uid)"><CardView :card="catalog[h.card]" compact/></button>
   </div>
   <div class="battle-visuals" aria-hidden="true">
    <div v-if="arrowStyle" class="aim-arrow" :style="arrowStyle"></div>
    <div v-if="drag&&draggedCard" class="drag-card" :style="{left:drag.at.x+'px',top:drag.at.y+'px'}"><CardView :card="draggedCard" compact/></div>
    <div v-for="f in fx" :key="f.id" class="battle-fx" :class="[f.kind,{absorbed:f.armor}]" :style="{left:f.point.x+'px',top:f.point.y+'px','--fx-size':f.point.size+'px'}">
     <img v-if="(f.kind==='death'||f.kind==='bounce')&&f.art" :src="portrait(f.art)" alt="">
     <span v-else-if="f.kind==='hit'">{{f.armor?'⛨ ':''}}{{f.text}}</span><span v-else-if="f.kind==='freeze'">❄</span>
    </div>
   </div>
  </div>
  <div v-if="historyOpen" class="overlay" @click.self="historyOpen=false"><section class="modal history-modal" role="dialog" aria-modal="true"><button class="close" aria-label="Закрыть" @click="historyOpen=false">×</button><h2>История боя</h2><p v-if="!history.length">Бой только начался.</p><ol v-else><li v-for="(line,i) in [...history].reverse()" :key="i">{{line}}</li></ol><button class="ghost" :disabled="busy" @click="restart">Начать заново</button></section></div>
  <div v-if="confirm" class="overlay" @click.self="confirm=false"><section class="modal"><h2>Завершить ход?</h2><button class="gold-button" @click="end">Да</button><button class="ghost" @click="confirm=false">Продолжить ход</button></section></div>
  <div v-if="inspected" class="overlay" @click.self="inspected=null"><section class="modal detail-modal" role="dialog" aria-modal="true"><button class="close" @click="inspected=null" aria-label="Закрыть">×</button><CardView :card="inspected"/><div class="detail-info"><h2>{{inspected.name}}</h2><p>{{inspected.text}}</p></div></section></div>
  <div v-if="state.winner!==null&&!busy" class="overlay"><section class="modal result-modal"><div class="emblem">✦</div><h2>{{state.winner===0?'Победа':state.winner===1?'Поражение':'Ничья'}}</h2><p>Учебный бой завершён</p><button class="gold-button" @click="restart">Сыграть снова</button><button class="ghost" @click="emit('back')">В меню</button></section></div>
 </section>
</template>
