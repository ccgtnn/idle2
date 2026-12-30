<script setup lang="ts">
import Tree from './Tree.vue'
import {maxHp} from './tree'
import {rerollable, enhanced, extraPick} from './fortune'
import type {JourneyHost} from './contract'
import {battleClock} from './battleClock'
import Gate from './Gate.vue'
import BattleHUD from './BattleHUD.vue'
import Chamber from './Chamber.vue'
import {refresh} from './progress'
import {currentTime} from '../../core/live-clock'
import DungeonRuntime from './DungeonRuntime.vue'
import {boardScene} from './boardScene'
import {combatNote} from './combatText'
import {journeySession} from './journeySession'
import BattleResult from './BattleResult.vue'
import PauseMenu from './PauseMenu.vue'
import PerkChoice from './PerkChoice.vue'
import CompanionPicker from './CompanionPicker.vue'
import {companions, modes, demoRoster, type Companion} from './companions'
import {biomes, helper} from './floors'
import {interval, multiplier, atPeak} from './series'
import {settleDiamonds} from './depths'
import {day} from '../../core/time'
import {capacity, equip, room, visit, advance, begin, draft, choose, cost, damage, foes, alive, switchTarget, type Battle} from "./battle"
import {computed, ref} from 'vue'
const canvas=ref<HTMLCanvasElement>(),size=ref(7),score=ref(0),combo=ref(0),moves=ref(0)
const menu=ref(false),busy=ref(false),message=ref(''),motion=ref(true)
const props=defineProps<{available:Companion[],host:JourneyHost,sandbox?:boolean}>()
const choices=computed<Companion[]>(()=>[...demoRoster.filter(id=>props.available.includes(id)),'solo' as const])
const guests=computed(()=>props.sandbox?props.available.filter(id=>!modes.includes(id)):[])
const chosen=ref<Companion>(choices.value[0])
const hero=computed(()=>companions[mode.value==='fight'?fight.value.hero:chosen.value])
const cinematic=ref(false)
const mode=ref<'ready'|'fight'|'training'>('ready')
const fight=ref<Battle>(begin()),floor=computed(()=>foes[fight.value.round])
const now=ref(currentTime())
const guest=computed(()=>!modes.includes(chosen.value))
const claimed=computed(()=>journey.value&&profile.value.daily?.date===day(now.value)&&profile.value.daily.paid.includes(fight.value.round))
const paidDiamonds=ref(0)
// Tick replaces the battle object every frame. Only invalidate loot on a changed input.
const depthState=computed(()=>fight.value.depths)
const through=computed(()=>fight.value.round-Number(!fight.value.hp||alive(fight.value)))
const build=computed(()=>fight.value.build)
const seed=computed(()=>fight.value.seed)
const date=computed(()=>day(now.value))
const projected=computed(()=>{
 if(journey.value&&!profile.value.run)return paidDiamonds.value
 return depthState.value?settleDiamonds(depthState.value,through.value,date.value,journey.value?profile.value.daily:undefined,build.value,seed.value).earned:0
})
const profile=ref(props.host.profile)
const warning=ref(props.host.warning??'')
const conflict=ref(false),pending=ref(false)
const battleTime=battleClock()
const gate=ref(!!profile.value.run||!props.available.length)
const journey=ref(false)
const shown=computed(()=>refresh(profile.value,now.value))
const launchReady=ref(false)
const treeOpen=ref(false),earnedXP=ref(0)
const firstPick=ref(false)
const ended=computed(()=>mode.value==='fight'&&(!fight.value.hp||!alive(fight.value))&&!busy.value)
const active=computed(()=>mode.value==='fight'&&!firstPick.value&&!menu.value&&!!fight.value.hp&&alive(fight.value))
const action=ref('')
const impact=ref(''),eventId=ref(0)
const layer=ref<HTMLCanvasElement>()
const session=journeySession(props.host,{profile,journey,pending,conflict,warning,earnedXP,paidDiamonds})
const {invest,due}=session
const nest=computed(()=>mode.value==='fight'&&fight.value.round>=20)
const cave=computed(()=>mode.value==='fight'&&fight.value.round>=10)
const scene:ReturnType<typeof boardScene> = boardScene({canvas,layer,mode,busy,menu,active,ended,firstPick,motion,cinematic,cave,
 size,score,combo,moves,eventId,action,impact,message,fight,record:session.record,step})
const {input,down,swipe,blast,help,restartHint,report,reset}=scene
function record(){session.record(fight.value,scene.board())}
function stable(){
 if(!busy.value&&!scene.locked())record()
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
 scene.restore(run.board)
 firstPick.value=menu.value=false
 battleTime.reset();restartHint()
 journey.value=true;gate.value=false;mode.value='fight'
}
function leave(){
 if(busy.value)return
 if(journey.value)session.record(fight.value,scene.board(),true)
 pick()
}
function reroll(){
 if(!cards.value.length||!rerollable(fight.value))return
 fight.value={...fight.value,rerolled:true}
 stable()
}
const route=ref(1)
const boost=computed(()=>multiplier(fight.value))
const encounter=computed(()=>room(fight.value))
function collect(option:0|1){
 if(!ended.value||menu.value)return
 fight.value=visit(fight.value,option)
 stable()
}
const cards=computed(()=>mode.value==='fight'&&!busy.value?draft(fight.value,firstPick.value):[])
function take(id:string){
 if(busy.value||!cards.value.length)return
 const picked=choose(fight.value,id,firstPick.value)
 if(picked===fight.value)return
 fight.value=picked
 if(picked.remainingCards){stable();return}
 if(firstPick.value){firstPick.value=false;battleTime.reset()}
 else void launch(true)
}
const other=computed(()=>fight.value.targetAdd?floor.value:helper)
const otherSeconds=computed(()=>Math.ceil((other.value.period-(fight.value.targetAdd?fight.value.elapsed:fight.value.addTime))/100)/10)
const stock=computed(()=>Math.floor(fight.value.charge/cost))
const limit=computed(()=>capacity(fight.value))
const full=computed(()=>stock.value>=limit.value)
const progress=computed(()=>fight.value.charge%cost)
const note=computed(()=>combatNote(fight.value))
function aim(){
 if(!busy.value&&active.value){restartHint();fight.value=switchTarget(fight.value);stable();impact.value='';message.value=''}
}
function step(t:number){
 if(conflict.value)return
 // Only committed moves lock time. A returned swap costs the same time as waiting.
 const turn=battleTime.advance(t,fight.value,active.value&&!scene.locked(),false)
 if(!turn)return
 if(turn==='pause'){pause();return}
 const {next,struck}=turn
 if(!next.hp)scene.cancel()
 if(struck)report(next)
 else fight.value=next
 if(journey.value&&(!next.hp||struck||due()))record()
}
function pick(){
 if(busy.value)return
 gate.value=journey.value;journey.value=false;now.value=currentTime()
 mode.value='ready';menu.value=false;battleTime.reset();impact.value=''
 firstPick.value=false;fight.value=begin(0,chosen.value)
 scene.clear()
}
function pause(){
 stable()
 restartHint()
 scene.cancel();battleTime.reset();menu.value=true
}
function resume(){battleTime.reset();menu.value=false}
async function launch(next=false,round=0,charged=false,lab=false){
 if(busy.value||(!next&&!choices.value.includes(chosen.value)&&!guests.value.includes(chosen.value)))return
 if(next&&(!ended.value||cards.value.length))return
 if(!next&&mode.value==='fight'&&!ended.value)return
 firstPick.value=lab&&!next
 if(next&&encounter.value>=0)return
 fight.value=next?advance(fight.value):begin(round,chosen.value,42+route.value,lab)
 if(!next){fight.value=equip(fight.value,profile.value.build??{});fight.value.hp=maxHp(fight.value.build);journey.value=false;route.value=route.value%999+1}
 if(charged&&!next&&round===6&&chosen.value!=='solo')fight.value.charge=3*cost
 impact.value='';mode.value='fight'
 await reset(floor.value.n)
 battleTime.reset()
}
function practice(n:number,demo=false){
 if(mode.value==='fight')return
 mode.value='training'
 void reset(n,demo)
}
const portraits=ref<string[][]>([[],[],[]])
const faces=computed(()=>portraits.value[nest.value?2:cave.value?1:0])
function ready(atlas:HTMLImageElement,images:string[][]){
 scene.mount(atlas)
 portraits.value=images
 launchReady.value=true
}
function hide(){
 restartHint()
 if(mode.value==='fight'&&!ended.value)pause()
}
</script>
<template>
<main :class="[chosen,{cave,nest,choosing:mode==='ready',frozen:mode==='fight'&&fight.freeze>0}]">
 <DungeonRuntime :running="launchReady&&!menu&&mode!=='ready'&&!conflict" :track-time="gate||journey" :sandbox="sandbox"
  @ready="ready" @frame="scene.paint" @clock="now=$event" @reset-time="scene.resetTime();battleTime.reset()"
  @save="stable" @hide="hide" @depart="depart"/>
 <aside v-if="conflict"  style="z-index:50"><div>{{warning}}. Открой игру заново, чтобы продолжить с последней записи.<button v-if="!sandbox" @click="host.close()">В окрестности</button></div></aside>
 <aside v-if="pending" style="z-index:49"><div>Сохранение…</div></aside>
 <Tree v-if="treeOpen" :profile="profile" :game="!sandbox" :warning="warning" @edit="invest" @back="treeOpen=false"/>
 <Gate @tree="treeOpen=true" v-else-if="gate&&mode==='ready'" :ready="launchReady" :profile="shown" :hero="chosen" :now="now" :warning="warning" @back="gate=false" @go="startPaid" @resume="restore" :game="!sandbox" @close="depart"><slot name="supply" :profile="profile" :update="updateProfile"/></Gate>
 <CompanionPicker v-else-if="mode==='ready'&&choices.length" :options="guest?guests:choices" :selected="chosen" :guests="guests" @choose="chosen=$event" @enter="guest?launch():(now=currentTime(),gate=true)">
  <slot name="tools" :solo="chosen==='solo'" :launch="launch" :practice="practice" :pause="pause"/>
  <button v-if="!sandbox" @click="depart">В окрестности</button>
 </CompanionPicker>
 <header><button aria-label="Правила и настройки" @click="pause">{{mode==='fight'?'II':'☰'}}</button>
 <button class="other" v-if="mode==='fight'&&fight.enemy&&fight.add" :disabled="busy" @click="aim">
 <img :src="faces[other.face]" alt=""><span>{{fight.round+1}} · {{other.name}} · {{fight.targetAdd?fight.enemy:fight.add}} HP<br>Удар {{fight.targetAdd?damage(fight):helper.hits[0]}} · {{otherSeconds.toFixed(1)}} с ⇄</span></button>
 <div v-else><small>{{mode==='training'?'ТРЕНИРОВКА':'ЭТАЖ '+(fight.round+1)+' / '+foes.length}}</small><h1>{{biomes[Math.floor(fight.round/10)]}}</h1></div>
 <button aria-label="Подсказка" :disabled="busy||mode==='ready'||ended" @click="help">?</button></header>
 <BattleHUD :fight="fight" :training="mode==='training'" :motion="motion" :faces="faces"
  :journey="journey" :diamonds="projected" :claimed="!!claimed" :impact="impact" :event-id="eventId" :score="score" :combo="combo" :moves="moves"/>
 <article :class="{series:mode==='fight'&&fight.streak,hot:boost>=2,maxed:atPeak(fight),animated:motion}">
 <div v-if="mode==='fight'&&fight.streak" class="fuse">
  <span :style="{transform:'scaleX('+fight.streakMs/interval(fight)+')'}"></span>
  <strong :key="fight.streak+'-'+boost">×{{String(boost).replace('.',',')}}</strong>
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
 <PerkChoice :reroll="rerollable(fight)" :enhanced="enhanced(fight)" :extra="extraPick(fight)" :second="!!fight.remainingCards" @reroll="reroll" v-if="cards.length&&!menu" :cards="cards" :motion="motion" :hero="hero.name" :floor="fight.round+(firstPick?1:2)" :ranks="fight.perks" @take="take"/>
 <Chamber v-if="ended&&!menu&&encounter>=0" :fight="fight" :encounter="encounter" :motion="motion"
  :stock="stock" :limit="limit" :full="full" :progress="progress" @collect="collect"/>
 <BattleResult v-else-if="ended&&!menu&&!cards.length" :fight="fight" :journey="journey" :profile="profile"
  :motion="motion" :earnedXP="earnedXP" :projected="projected" @next="launch(true)" @restart="launch(false,0,false,fight.lab)" @pick="pick"/>
 <PauseMenu v-if="menu" :fight="fight" :mode="mode" :journey="journey" :profile="profile" :chosen="chosen"
  :projected="projected" :warning="warning" :busy="busy" :sandbox="sandbox" v-model:route="route" v-model:motion="motion"
  @resume="resume" @leave="leave" @pick="pick" @depart="depart" @launch="launch(false,$event)" @practice="practice"/>
</main>
</template>
<style src="./screen.css"></style>
