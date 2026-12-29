<script setup lang="ts">
import {ref,watch,onMounted,onBeforeUnmount,computed,shallowReactive} from 'vue'
import {used,stat,claimEgg,type Site,initial,plant,collect,step,products,arm,baitPrice,catchTap,storeCage,space,starvation,predator} from './index'
import {gesture} from './sweep'
import Glade from './Glade.vue'
import Effects from './Effects.vue'
import Buildings from './Buildings.vue'
import Animals from './Animals.vue'
import Crops from './Crops.vue'
import {sec,pos,moving} from './layout'
import {project} from './motion'
import type {FarmEvent} from './events'
import './motion.css'
import Sound from './Sound.vue'
import Weather from './Weather.vue'
import Panel from './Panel.vue'
import Icon from './Icon.vue'
// The herd has one visual update per tick. Observe membership, not every steering adjustment.
function newFarm(campaign=false){
 const farm=initial(campaign)
 farm.animals=shallowReactive(farm.animals)
 return farm
}
const s=ref(newFarm()),tab=ref<Site|'shop'|'pause'|'win'|'road'|null>(null)
const effects=ref<InstanceType<typeof Effects>|null>(null)
const session=ref(0)
const events:FarmEvent[]=[]
function publish(){
 for(const event of events)effects.value?.add(project(event),s.value.tick)
 events.length=0
}
function pickup(id?:number){
 const msg=id===undefined?storeCage(s.value,events):collect(s.value,id,events)
 publish()
 note(msg,msg?180:id===undefined?760:820)
}
function restart(campaign=false){
 const seed=s.value.season.seed
 session.value++;s.value=newFarm(campaign);s.value.season.seed=seed*16807%2147483647;wheat.value=false;until.value=0;tab.value=null
}
const dock=ref(false)
const wheat=ref(false),message=ref(''),until=ref(0)
const sound=ref<InstanceType<typeof Sound>|null>(null)
const muted=ref(false)
function unlock(e:PointerEvent){
 if(s.value.season.seed===17&&s.value.tick<150)s.value.season.seed=1+Math.floor(e.timeStamp*1000)%2147483646
 sound.value?.unlock()
}
function note(messageText='',hz=540){
 if(messageText){message.value=messageText;until.value=s.value.tick+22}
 sound.value?.play(hz)
}
function bonus(){
 if(claimEgg(s.value))note('Золотое яйцо · +15 монет',820)
}
const field=ref<HTMLElement>()
function background(){
 if(field.value?.ownerDocument.hidden&&!tab.value)tab.value='pause'
}
onMounted(()=>{
 field.value?.ownerDocument.addEventListener('visibilitychange',background)
 background()
})
function tick(){
 if(tab.value)return
 const before=s.value.revenue,msg=step(s.value,events)
 effects.value?.expire(s.value.tick)
 publish()
 if(msg)note(msg,640)
 if(before<180&&s.value.revenue>=180)tab.value='win'
}
const sweep=gesture(()=>s.value,pickup,sow)
watch(tab,(panel,_,cleanup)=>{
 sweep.cancel()
 if(panel)return
 const timer=setInterval(tick,100)
 cleanup(()=>clearInterval(timer))
},{immediate:true})
onBeforeUnmount(()=>{
 field.value?.ownerDocument.removeEventListener('visibilitychange',background)
})
const clock=computed(()=>[Math.floor(s.value.tick/600),Math.floor(s.value.tick/10)%60].map(x=>String(x).padStart(2,'0')).join(':'))
function sow(x:number,y:number){
 const error=plant(s.value,x,y,wheat.value)
 if(!error)effects.value?.add({kind:'water',icon:65,x,y},s.value.tick)
 note(error,error?180:540)
}
const hint=computed(()=>{
 const f=s.value
 if(f.enemy?.blockedX)return 'Собака держит зверя · поймай за '+f.enemy.hp+' кас.'
 if(f.enemy)return 'Поймай зверя! Осталось касаний · '+f.enemy.hp
 if(until.value>f.tick)return message.value
 if(f.cage)return 'Забери клетку · нужно '+space(f.cage.kind)+' места на складе'
 if(f.campaign&&!f.animals.length)return 'Купи животное или выращивай пшеницу'
 if(f.campaign&&f.animals.some(a=>a.hunger>=starvation-150))return 'Срочно вырасти траву! Животные голодают'
 if(used(f)>=stat(f,'store'))return f.trip?'Склад полон · переработай продукты':'Склад полон · отправь товары на рынок'
 if(!f.water&&f.season.active!=='rain')return f.refill?'Колодец наполняется…':'Нажми на колодец, чтобы набрать воду'
 if(wheat.value)return 'Коснись поляны для посева пшеницы'
 if(f.animals.some(a=>!a.food&&!a.satiety)&&!f.grass.length)return 'Нужен корм · коснись поляны'
 if(f.tick>=80&&f.tick<135&&f.drops.length>1)return 'Проведи пальцем по продуктам для сбора'
 if(f.campaign)return 'Проба кампании · корми животных вовремя'
 return f.tick>=35&&f.tick<76?'Полив · коснись поляны для роста травы':''
})
</script>
<template>
<main ref="field" @pointerdown.capture="unlock" @pointerdown="!tab&&sweep.begin($event)" @pointermove="sweep.move" @pointerup="sweep.end" @pointercancel="sweep.cancel" @lostpointercapture.self="sweep.cancel" :class="{paused:!!tab}">
<Sound ref="sound" :farm="s" :quiet="muted||!!tab"/>
<Glade :weather="s.season.active"/>
<Weather :sky="s.season" :seconds="Math.ceil((s.season.until-s.tick)/10)" @claim="bonus"/>
<Effects ref="effects" :key="session"/>
<header><span><Icon :n="69"/>{{s.money}}</span><span class="target" aria-label="Выручка"><Icon :n="9"/>{{s.revenue}}/180<em :style="{width:Math.min(100,s.revenue/1.8)+'%'}"></em></span><span><Icon :n="71"/>{{clock}}</span><button aria-label="Пауза" @click="tab='pause'"><em></em></button></header>
<Buildings :s="s" @open="b=>{dock=false;tab=b}"/>
<Crops :s="s"/>
<div class="flock"><Animals :s="s" :tick="s.tick"/></div>
<button v-for="d in s.drops" v-memo="[d.id, Math.min(6,Math.ceil((d.expires-s.tick)/10))]" :key="d.id" class="obj drop" :aria-label="products[d.item][0]" :style="pos(d.x,d.y,17)" :data-drop="d.id" @click="!$event.detail&&pickup(d.id)"><Icon :n="d.item==='egg'?70:products[d.item][2]"/><small v-if="d.expires-s.tick<=50">{{sec(d.expires-s.tick)}}</small></button>
<button v-if="s.enemy" class="obj enemy" :style="moving(predator(s)!.x,55,22)" aria-label="Поймать зверя" @click="note(catchTap(s),250)"><Icon :n="s.enemy.icon"/><small>×{{s.enemy.hp}} · {{sec(s.enemy.end-s.tick)}}</small></button>
<button class="obj trap" aria-label="Поставить ловушку" :disabled="s.armed||!!s.enemy" :style="pos(88,69,19)" @click="note(arm(s))">
 <Icon :n="s.armed?42:41"/><small>{{s.armed?'Готова':'Ловушка · '+baitPrice}}</small>
</button>
<button v-if="s.cage" class="obj cage" aria-label="Забрать клетку" :style="pos(s.cage.x,s.cage.y,21)" @click="pickup()">
 <Icon :n="products[s.cage.kind][2]"/><small>{{sec(s.cage.end-s.tick)}}</small>
</button>
<div v-if="hint" id="hint">{{hint}}</div>
<footer :inert="!!tab">
<button :class="{selected:wheat}" :aria-pressed="wheat" @click="wheat=!wheat;note(wheat?'Пшеница · коснись поляны для посева':'Полив · вырастает трава')" ><Icon :n="wheat?22:65"/>{{wheat?'Пшеница':'Полив'}}</button>
<button @click="tab='shop'"><Icon :n="66"/>Купить<b>{{s.animals.length}} / 7</b></button>
<button aria-label="Развитие фермы" @click="tab='road'"><Icon :n="67"/>Развитие</button>
<button @click="dock=true;tab='cart'"><Icon :n="68"/>Рынок<b v-if="s.trip">{{sec(s.trip)}}</b></button>
</footer>
<Panel v-if="tab" @feedback="note($event,820)" :muted="muted" @sound="muted=!muted" :key="tab" :dock="dock && tab==='cart'" :tab="tab" :s="s" @road="tab='road'" @close="tab=null" @restart="restart"/>
</main>
</template>
