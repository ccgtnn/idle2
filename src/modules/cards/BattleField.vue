<script setup lang="ts">
import {computed,ref,shallowRef,onBeforeUnmount} from 'vue'
import {catalog} from './catalog'
import {training,trainingOpponentSteps} from './scenario'
import {dispatch} from './engine'
import {aims,attackTargets,heroAttackTargets,heroPowerTargets,sameTarget,unitAt} from './targets'
import {portrait,arenaArt,heroToolArt} from './art'
import {arenaMeta} from './arena'
import {eventText,targetKey,gestureDirection} from './presentation'
import {slots,type Command,type HeroStars,type Settings,type Slot,type Target,type Card,type BattleStep,type Side} from './model'
import CardView from './CardView.vue'
import UnitToken from './UnitToken.vue'
import HeroTools from './HeroTools.vue'
import {heroPowers,type HeroPower} from './hero'
import {planFx} from './fx/plan'
import {FxPlayer,type Anchors} from './fx/player'
import type {Point as FxPoint} from './fx/light'

const props=defineProps<{roster:readonly HeroStars[];settings:Settings;focus?:HeroStars['id']}>()
const emit=defineEmits<{back:[]}>()
const state=shallowRef(training(props.roster,props.focus)),selectedHand=ref<number|null>(null),attacker=ref<Slot|'hero'|null>(null),powerSelected=ref(false),inspectedPower=ref<HeroPower|null>(null),placement=ref<Slot|null>(null),message=ref(''),inspected=ref<Card|null>(null),confirm=ref(false)
const shell=ref<HTMLElement|null>(null),historyOpen=ref(false),busy=ref(false),history=ref<string[]>([])
const theme=computed(()=>arenaMeta(props.settings.arena))
const player=computed(()=>state.value.sides[0]),enemy=computed(()=>state.value.sides[1])
const heroArt=computed(()=> 'cel')
const chosen=computed(()=>{const h=player.value.hand.find(h=>h.uid===selectedHand.value);return h?catalog[h.card]:null})
const untargeted=computed(()=>!!chosen.value&&chosen.value.type!=='unit'&&!chosen.value.aim)
const heroLegal=computed(()=>heroAttackTargets(catalog,state.value,0))
const powerLegal=computed(()=>heroPowerTargets(state.value,0))
const legal=computed<Target[]>(()=>powerSelected.value?powerLegal.value:attacker.value==='hero'?heroLegal.value:attacker.value!==null?attackTargets(catalog,state.value,0,attacker.value):chosen.value?.aim?aims(state.value,0,chosen.value.aim):[])
const active=computed(()=>!busy.value&&state.value.active===0&&state.value.winner===null)
const hint=computed(()=>message.value||(busy.value?(state.value.winner!==null?'Последний удар…':state.value.active===1?'Ход ордена':'Розыгрыш…'):attacker.value!==null?'Выберите цель атаки':powerSelected.value?heroPowers[player.value.power].name+' · выберите цель':chosen.value?.type==='unit'&&placement.value===null?'Выберите свободную ячейку':untargeted.value?'Подтвердите розыгрыш':chosen.value?'Выберите цель':'Ход '+Math.ceil(state.value.turn/2)+' · Ваш ход'))
const ready=(slot:Slot)=>attackTargets(catalog,state.value,0,slot).length>0
const rows=[[0,1,2,3],[4,5,6,7]] as const
function clear(){selectedHand.value=null;attacker.value=null;powerSelected.value=false;placement.value=null;message.value=''}
function isTarget(t:Target){return active.value&&legal.value.some(a=>sameTarget(a,t))&&(powerSelected.value||attacker.value!==null||chosen.value?.type==='spell'||placement.value!==null)}
function selectPower(side:Side,toggle=true){
 if(side===1||!active.value||!powerLegal.value.length){
  inspectedPower.value=heroPowers[state.value.sides[side].power];return false
 }
 if(toggle&&powerSelected.value){clear();return false}
 clear();powerSelected.value=true;return true
}
function ownHero(toggle=true){
 if(!active.value)return false
 const t:Target={kind:'hero',side:0}
 if(isTarget(t)){target(t);return false}
 if(!heroLegal.value.length){message.value=player.value.weapon?'Герой уже атаковал':'Оружие не экипировано';return false}
 if(toggle&&attacker.value==='hero'){clear();return false}
 clear();attacker.value='hero';return true
}
function selectHand(uid:number,toggle=true){
 if(!active.value)return false
 if(toggle&&selectedHand.value===uid){clear();return false}
 const h=player.value.hand.find(h=>h.uid===uid);if(!h)return false
 clear()
 const card=catalog[h.card]
 if(card.mana>player.value.mana){inspected.value=card;message.value='Недостаточно маны';return false}
 if(card.type==='unit'&&player.value.board.every(Boolean)){message.value='Поле заполнено';return false}
 if(card.type==='spell'&&card.aim&&!aims(state.value,0,card.aim).length){inspected.value=card;message.value='Нет допустимой цели';return false}
 selectedHand.value=uid;return true
}
function play(target?:Target){
 if(selectedHand.value===null)return
 perform({kind:'play',side:0,hand:selectedHand.value,slot:placement.value??undefined,target})
}
function own(slot:Slot){
 if(!active.value)return
 const u=player.value.board[slot]
 const t:Target={kind:'unit',side:0,slot}
 if(isTarget(t)){target(t);return}
 if(chosen.value?.type==='unit'&&!u){
  placement.value=slot;message.value=''
  if(!chosen.value.aim||legal.value.length===0)play()
  return
 }
 if(u){clear();if(ready(slot))attacker.value=slot;else inspected.value=catalog[u.card]}
}
function target(t:Target){
 if(!active.value)return
 if(isTarget(t)){
  if(powerSelected.value)perform({kind:'heroPower',side:0,target:t})
  else if(attacker.value==='hero')perform({kind:'heroAttack',side:0,target:t})
  else if(attacker.value!==null)perform({kind:'attack',side:0,slot:attacker.value,target:t})
  else play(t)
 }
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

type Source={kind:'card';uid:number}|{kind:'unit';side:Side;slot:Slot}|{kind:'target';target:Target}|{kind:'power';side:Side}|{kind:'hero'}
interface Hold {id:number;source:Source;x:number;y:number;button:HTMLElement;mode:'pending'|'drag'|'scroll';origin:Point}
let held:Hold|null=null,holdTimer:ReturnType<typeof setTimeout>|null=null,blockClick=false
const drag=ref<{source:Source;origin:Point;at:Point}|null>(null)
function stopTimer(){if(holdTimer!==null){clearTimeout(holdTimer);holdTimer=null}}
function inspectSource(source:Source){
 if(source.kind==='power'){inspectedPower.value=heroPowers[state.value.sides[source.side].power];return}
 if(source.kind==='target'||source.kind==='hero')return
 const id=source.kind==='card'?player.value.hand.find(h=>h.uid===source.uid)?.card:state.value.sides[source.side].board[source.slot]?.card
 if(id)inspected.value=catalog[id]
}
function startGesture(e:PointerEvent,source:Source){
 if(!active.value||held||e.button!==0)return
 const button=e.currentTarget as HTMLElement,r=button.getBoundingClientRect(),s=shell.value!.getBoundingClientRect()
 held={id:e.pointerId,source,x:e.clientX,y:e.clientY,button,mode:'pending',origin:{x:r.left+r.width/2-s.left,y:r.top+r.height/2-s.top,size:r.width}}
 if(source.kind==='target'||source.kind==='hero'||source.kind==='unit'&&!state.value.sides[source.side].board[source.slot])return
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
  else if(src.kind==='power'){if(!selectPower(src.side,false)){held.mode='scroll';return}}
  else if(src.kind==='hero'){if(!ownHero(false)){held.mode='scroll';return}}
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
  else if(src.kind==='power')selectPower(src.side)
  else if(src.kind==='hero')ownHero()
  else if(src.kind==='target')target(src.target)
  else if(src.side===0)own(src.slot)
  else target({kind:'unit',side:1,slot:src.slot})
  return
 }
 if(was.mode!=='drag')return
 blockClick=true
 if(untargeted.value&&(contains('hero-0',e.clientX,e.clientY)||contains('weapon-0',e.clientX,e.clientY)||slots.some(s=>contains('unit-0-'+s,e.clientX,e.clientY))||slots.some(s=>contains('unit-1-'+s,e.clientX,e.clientY)))){play();return}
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
 const d=drag.value;if(!d||d.source.kind==='card'&&(chosen.value?.type==='unit'||untargeted.value))return null
 const dx=d.at.x-d.origin.x,dy=d.at.y-d.origin.y
 return {left:d.origin.x+'px',top:d.origin.y+'px',width:Math.hypot(dx,dy)+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'}
})
const draggedCard=computed(()=>drag.value?.source.kind==='card'?chosen.value:null)

// Capture geometry once per command; the painter never queries the DOM during a frame.
const canvas=ref<HTMLCanvasElement|null>(null)
let effects:FxPlayer|undefined,epoch=0
const portraits=new Map<string,HTMLImageElement>()
function imageFor(art:string){
 let image=portraits.get(art)
 if(!image&&canvas.value){
  image=canvas.value.ownerDocument.createElement('img');image.src=portrait(art);portraits.set(art,image)
 }
 return image
}
function anchors(step:BattleStep):Anchors{
 const bounds=shell.value!.getBoundingClientRect(),points=new Map<string,FxPoint>(),images=new Map<string,HTMLImageElement>()
 let attacker:HTMLElement|undefined
 for(const el of shell.value!.querySelectorAll<HTMLElement>('[data-zone]')){
  const key=el.dataset.zone!,r=el.getBoundingClientRect()
  const radius=key.startsWith('unit-')?bounds.width*.078:key.startsWith('row-')?r.width/8.8:Math.min(r.width,r.height)/2
  points.set(key,{x:r.left+r.width/2-bounds.left,y:r.top+r.height/2-bounds.top,r:radius})
  if(key.startsWith('hero-')){const img=el.querySelector<HTMLImageElement>('img');if(img)images.set('hero:'+key,img)}
 }
 for(const e of step.after.events){
  if(e.target?.kind!=='unit'||!e.card)continue
  const key=targetKey(e.target),art=catalog[e.card]?.art
  if(e.type==='death'||e.type==='bounce'){
   const image=zone(key)?.querySelector<HTMLImageElement>('.unit-token img')
   if(image)images.set('depart:'+key,image)
  }else if(e.type==='summon'&&art){
   const image=imageFor(art);if(image)images.set('summon:'+key,image)
  }
 }
 if(step.command.kind==='heroAttack')attacker=zone('hero-'+step.command.side)??undefined
 if(step.command.kind==='attack')attacker=zone('unit-'+step.command.side+'-'+step.command.slot)?.querySelector<HTMLElement>('.unit-token')??undefined
 return {w:bounds.width,h:bounds.height,points,images,attacker}
}
async function present(step:BattleStep,ticket:number){
 if(ticket!==epoch)return
 const commit=()=>{
  if(ticket!==epoch)return
  state.value=step.after
  if(step.after.winner!==null){historyOpen.value=false;inspected.value=null;inspectedPower.value=null}
  history.value=[...history.value,...step.after.events.map(e=>eventText(catalog,step.before,step.after,e))].slice(-100)
 }
 if(props.settings.animations&&canvas.value&&shell.value){
  effects??=new FxPlayer(canvas.value)
  await effects.play(planFx(catalog,step),anchors(step),commit)
 }else commit()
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
 epoch++;effects?.clear();cancelGesture();busy.value=false;history.value=[];historyOpen.value=false;inspected.value=null;inspectedPower.value=null;confirm.value=false;state.value=training(props.roster,props.focus);clear()
}
onBeforeUnmount(()=>{epoch++;effects?.dispose();portraits.clear();stopTimer();held=null})
function fanStyle(i:number,count:number){
 const j=(i%5)-(Math.min(5,count)-1)/2
 return {'--fan-turn':(j*3)+'deg','--fan-shift':(j*j*.55)+'cqw'}
}
</script>
<template>
 <section class="screen battle-screen" @pointerdown.capture="resetClick" @click.capture="suppress">
  <div ref="shell" class="battle-shell" :class="{'busy':busy}" :style="{'--arena-base':theme.base,'--arena-accent':theme.accent}" :data-arena="theme.id" :aria-busy="busy" @pointermove="moveGesture" @pointerup="finishGesture" @pointercancel="cancelGesture">
   <header class="battle-toolbar">
    <button class="battle-nav" aria-label="В меню" @click="emit('back')">‹</button>
    <div class="battle-caption"><h1>{{theme.name}}</h1><p v-if="settings.hints||message||busy" role="status">{{hint}}</p><p v-else>Ход {{Math.ceil(state.turn/2)}}</p></div>
    <div class="battle-tools"><button v-if="chosen||attacker!==null||powerSelected" class="battle-nav" aria-label="Отмена" @click="clear">×</button><button class="battle-nav" aria-label="История боя" :disabled="state.winner!==null" @click="historyOpen=true">☰</button></div>
   </header>
   <div class="fighter enemy-fighter">
    <b class="hero-mana" data-zone="mana-1">◆ {{enemy.mana}}/{{enemy.maxMana}}</b>
    <button class="hero-portrait" :class="{targetable:isTarget({kind:'hero',side:1}),fallen:enemy.health<=0,victorious:state.winner===1}" data-zone="hero-1" aria-label="Герой ордена" @pointerdown="startGesture($event,{kind:'target',target:{kind:'hero',side:1}})" @click="target({kind:'hero',side:1})">
     <img :src="portrait('cultist')" alt="" draggable="false"><b class="hero-hp">{{Math.max(0,enemy.health)}}</b><span v-if="enemy.armor" class="hero-armor">{{enemy.armor}}</span>
    </button>
    <HeroTools :fighter="enemy" :side="1" :available="!enemy.powerUsed&&enemy.mana>=heroPowers[enemy.power].cost&&state.active===1" @power="selectPower(1)"/>
    <span class="fighter-name">Тайный орден<small>{{enemy.hand.length}} карт в руке</small></span>
   </div>
   <div class="battle-board" :style="{backgroundImage:'url('+arenaArt(theme.id)+')'}">
    <div v-for="(row,r) in rows" :key="'e'+r" class="board-row" :data-zone="'row-1-'+r" :class="{rowtarget:isTarget({kind:'row',side:1,row:r as 0|1})}">
     <button v-for="slot in row" :key="slot" class="board-slot" :data-zone="'unit-1-'+slot" :class="{targetable:isTarget({kind:'unit',side:1,slot})}" :aria-label="'Враг '+(slot+1)" @pointerdown="startGesture($event,{kind:'unit',side:1,slot})" @click="target({kind:'unit',side:1,slot})">
      <UnitToken v-if="enemy.board[slot]" :key="enemy.board[slot]!.uid" :unit="enemy.board[slot]!"/><span v-else class="slot-empty"></span>
     </button>
     <button v-if="isTarget({kind:'row',side:1,row:r as 0|1})" class="row-pick" :aria-label="'Выбрать ряд '+(r+1)" @pointerdown="startGesture($event,{kind:'target',target:{kind:'row',side:1,row:r as 0|1}})" @click="target({kind:'row',side:1,row:r as 0|1})">Выбрать ряд</button>
    </div>
    <div class="field-divider" aria-hidden="true"><i></i><span>✦</span><i></i></div>
    <div v-for="(row,r) in rows" :key="'p'+r" class="board-row">
     <button v-for="slot in row" :key="slot" class="board-slot" :data-zone="'unit-0-'+slot" :class="{ready:ready(slot)&&active,targetable:isTarget({kind:'unit',side:0,slot}),chosen:attacker===slot||placement===slot,placeable:chosen?.type==='unit'&&!player.board[slot]}" :aria-label="'Ваш отряд '+(slot+1)" @pointerdown="startGesture($event,{kind:'unit',side:0,slot})" @click="own(slot)">
      <UnitToken v-if="player.board[slot]" :key="player.board[slot]!.uid" :unit="player.board[slot]!"/><span v-else class="slot-empty"></span>
     </button>
    </div>
   </div>
   <div class="fighter player-fighter">
    <div class="turn-details"><b class="hero-mana" data-zone="mana-0">◆ {{player.mana}}/{{player.maxMana}}</b><small>{{state.active===0?'Ваш ход':'Ход ордена'}} · {{Math.ceil(state.turn/2)}}</small></div>
    <button class="hero-portrait" :class="{targetable:isTarget({kind:'hero',side:0}),heroReady:heroLegal.length&&active,heroChosen:attacker==='hero',fallen:player.health<=0,victorious:state.winner===0}" data-zone="hero-0" aria-label="Ваш герой" @pointerdown="startGesture($event,{kind:'hero'})" @click="ownHero()"><img :src="portrait(heroArt)" alt="" draggable="false"><b class="hero-hp">{{Math.max(0,player.health)}}</b><span v-if="player.armor" class="hero-armor">{{player.armor}}</span></button>
    <HeroTools :fighter="player" :side="0" :available="active&&powerLegal.length>0" :selected="powerSelected" :armed="active&&heroLegal.length>0" @weapon="ownHero()" @power="selectPower(0)" @power-down="startGesture($event,{kind:'power',side:0})"/>
    <button class="gold-button end-turn" :disabled="!active" @click="untargeted?play():settings.confirmEnd?confirm=true:end()">{{untargeted?'Разыграть':'Конец хода'}}</button>
   </div>
   <div class="hand" :class="{overflowing:player.hand.length>5}" aria-label="Ваша рука">
    <button v-for="(h,i) in player.hand" :key="h.uid" class="hand-card" :style="fanStyle(i,player.hand.length)" :class="{selected:selectedHand===h.uid,unaffordable:catalog[h.card].mana>player.mana}" :aria-label="catalog[h.card].name" @pointerdown="startGesture($event,{kind:'card',uid:h.uid})" @click="selectHand(h.uid)"><CardView :card="catalog[h.card]" :copied="h.copied" compact/></button>
   </div>
   <div class="battle-visuals" aria-hidden="true">
    <div v-if="arrowStyle" class="aim-arrow" :style="arrowStyle"></div>
    <div v-if="drag&&draggedCard" class="drag-card" :style="{left:drag.at.x+'px',top:drag.at.y+'px'}"><CardView :card="draggedCard" compact/></div>
    <canvas ref="canvas" class="effects-canvas" width="1" height="1" data-running="false"></canvas>
   </div>
  </div>
  <div v-if="historyOpen" class="overlay" @click.self="historyOpen=false"><section class="modal history-modal" role="dialog" aria-modal="true"><button class="close" aria-label="Закрыть" @click="historyOpen=false">×</button><h2>История боя</h2><p v-if="!history.length">Бой только начался.</p><ol v-else><li v-for="(line,i) in [...history].reverse()" :key="i">{{line}}</li></ol><button class="ghost" :disabled="busy" @click="restart">Начать заново</button></section></div>
  <div v-if="confirm" class="overlay" @click.self="confirm=false"><section class="modal"><h2>Завершить ход?</h2><button class="gold-button" @click="end">Да</button><button class="ghost" @click="confirm=false">Продолжить ход</button></section></div>
  <div v-if="inspectedPower" class="overlay" @click.self="inspectedPower=null"><section class="modal ability-modal" role="dialog" aria-modal="true"><button class="close" aria-label="Закрыть" @click="inspectedPower=null">×</button><img :src="heroToolArt(inspectedPower.art)" :alt="inspectedPower.name"><h2>{{inspectedPower.name}}</h2><p class="ability-cost">◆ {{inspectedPower.cost}} маны</p><p>{{inspectedPower.text}}</p></section></div>
  <div v-if="inspected" class="overlay" @click.self="inspected=null"><section class="modal detail-modal" role="dialog" aria-modal="true"><button class="close" @click="inspected=null" aria-label="Закрыть">×</button><CardView :card="inspected"/><div class="detail-info"><h2>{{inspected.name}}</h2><p>{{inspected.text}}</p></div></section></div>
  <div v-if="state.winner!==null&&!busy" class="overlay"><section class="modal result-modal" :class="{won:state.winner===0,lost:state.winner===1}"><div class="emblem">{{state.winner===0?'✦':state.winner===1?'◇':'⚖'}}</div><h2>{{state.winner===0?'Победа':state.winner===1?'Поражение':'Ничья'}}</h2><p>Учебный бой завершён</p><button class="gold-button" @click="restart">Сыграть снова</button><button class="ghost" @click="emit('back')">В меню</button></section></div>
 </section>
</template>
