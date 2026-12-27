<script setup lang="ts">
import {ref,onUnmounted,computed} from 'vue'
import {claimEgg,kinds,helpers,type Site,initial,plant,collect,step,sites,buildings,stat,used,products,arm,baitPrice,catchTap,storeCage,space,cycle,starvation,predator} from './index'
import Effects from './Effects.vue'
import Workshop from './Workshop.vue'
import './motion.css'
import Sound from './Sound.vue'
import Weather from './Weather.vue'
import Panel from './Panel.vue'
import Icon from './Icon.vue'
const s=ref(initial()),tab=ref<Site|'shop'|'pause'|'win'|'road'|null>(null)
const effects=ref<InstanceType<typeof Effects>|null>(null)
const session=ref(0)
function perform(fn:()=>string){return effects.value?effects.value.perform(fn):fn()}
function restart(campaign=false){
 const seed=s.value.season.seed
 session.value++;s.value=initial(campaign);s.value.season.seed=seed*16807%2147483647;wheat.value=false;until.value=0;tab.value=null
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
const timer=setInterval(()=>{
 if(tab.value)return
 const before=s.value.revenue,msg=perform(()=>step(s.value))
 if(msg)note(msg,640)
 if(before<180&&s.value.revenue>=180)tab.value='win'
},100)
onUnmounted(()=>{clearInterval(timer)})
const sec=(t:number)=>Math.ceil(t/10)+' с'
const clock=computed(()=>[Math.floor(s.value.tick/600),Math.floor(s.value.tick/10)%60].map(x=>String(x).padStart(2,'0')).join(':'))
function label(b:Site){
 const f=s.value
 if(b==='well')return f.refill?sec(f.refill):f.water+'/'+stat(f,b)
 if(b==='store')return used(f)+'/'+stat(f,b)
 if(b==='cart')return f.trip?sec(f.trip):'Рынок'
 return f.jobs[b]?sec(f.jobs[b]!.ticks):buildings[b][0]
}
function pos(x:number,y:number,w:number){return {left:x+'%',top:y+'%',width:w+'%'}}
function sow(e:PointerEvent){
 const r=(e.currentTarget as HTMLElement).getBoundingClientRect()
 const x=(e.clientX-r.left)*100/r.width,y=(e.clientY-r.top)*100/r.height
 const error=plant(s.value,x,y,wheat.value)
 if(!error)effects.value?.add({kind:'water',icon:13,x,y})
 note(error)
}
const hint=computed(()=>{
 const f=s.value
 if(f.enemy?.blockedX)return 'Собака держит зверя · поймай за '+f.enemy.hp+' кас.'
 if(f.enemy)return 'Поймай зверя! Осталось касаний · '+f.enemy.hp
 if(until.value>f.tick)return message.value
 if(f.cage)return 'Забери клетку · нужно '+space(f.cage.kind)+' места на складе'
 if(f.campaign&&!f.animals.length)return 'Купи животное или выращивай пшеницу'
 if(f.campaign&&f.animals.some(a=>a.hunger>=starvation-150))return 'Срочно вырасти траву! Животные голодают'
 if(!f.water&&f.season.active!=='rain')return f.refill?'Колодец наполняется…':'Нажми на колодец, чтобы набрать воду'
 if(wheat.value)return 'Коснись поляны для посева пшеницы'
 if(f.animals.some(a=>!a.food&&!a.satiety)&&!f.grass.length)return 'Нужен корм · коснись поляны'
 if(f.campaign)return 'Проба кампании · корми животных вовремя'
 return f.tick<65?'Коснись поляны, чтобы вырастить траву':f.revenue>=180?'Свободная игра':'Продай товаров на 180 монет'
})
</script>
<template>
<main @pointerdown.capture="unlock" @pointerdown.self="sow" :class="{paused:!!tab}">
<Sound ref="sound" :farm="s" :quiet="muted||!!tab"/>
<Weather :sky="s.season" :tick="s.tick" @claim="bonus"/>
<Effects ref="effects" :key="session" :farm="s"/>
<header><span><Icon :n="14"/>{{s.money}}</span><span>{{s.revenue}}/180</span><span>{{clock}}</span><button aria-label="Пауза" @click="tab='pause'">II</button></header>
<button v-for="b in sites" :key="b" class="obj building" :class="'lv'+s.levels[b]" :aria-label="buildings[b][0]" :style="pos(buildings[b][2],buildings[b][3],b==='store'?34:b==='cart'||b==='well'?29:23)" @click="dock=false;tab=b">
<Workshop :site="b" :farm="s"/><small>{{label(b)}}</small><b v-if="s.levels[b]">{{'★'.repeat(s.levels[b])}}</b></button>
<div v-for="g in s.grass" :key="g.id" class="obj sprout" :style="pos(g.x,g.y,14)"><Icon :n="8"/></div>
<div v-for="w in s.wheat" :key="w.id" class="obj crop" :style="pos(w.x,w.y,13)"><Icon :n="22" :style="{animationDuration:w.grow/10+'s'}"/><small>{{sec(w.ready-s.tick)}}</small></div>
<div v-for="a in s.animals" :key="'animal'+a.id" class="obj animal" :class="a.mood" :style="pos(a.x,a.y,a.cow?24:18)">
 <Icon :n="a.frame" :style="{transform:'scaleX('+a.dir+')'}"/>
 <small v-if="a.mood==='flee'" class="alarm">!</small>
 <small v-else-if="a.satiety" class="fed">
  <Icon :n="a.cow?19:9"/>{{sec((a.satiety-1)%cycle(a.cow)+1)}}
  <em :style="{width:(a.satiety*50/cycle(a.cow))+'%'}"/>
 </small>
 <small v-else-if="!a.food||s.campaign" class="hungry" :class="{alarm:s.campaign&&a.hunger>=starvation-150}">
  <Icon :n="8"/>{{s.campaign?sec(starvation-a.hunger):''}}
 </small>
</div>
<template v-for="k in kinds" :key="k">
 <div v-if="s.pets[k]" class="obj pet" :class="k" :aria-label="helpers[k].name" role="img" :style="pos(s.pets[k]!.x,s.pets[k]!.y,k==='cat'?16:18)">
  <Icon :n="s.pets[k]!.frame" :style="{transform:'scaleX('+s.pets[k]!.dir+')'}"/>
  <small v-if="s.pets[k]!.badge!=null">+<Icon :n="s.pets[k]!.badge!"/></small>
 </div>
</template>
<button v-for="d in s.drops" :key="d.id" class="obj drop" :aria-label="products[d.item][0]" :style="pos(d.x,d.y,14)" @click="note(perform(()=>collect(s,d.id)),820)"><Icon :n="products[d.item][2]"/><small v-if="d.expires-s.tick<50">{{sec(d.expires-s.tick)}}</small></button>
<button v-if="s.enemy" class="obj enemy" :style="pos(predator(s)!.x,55,22)" aria-label="Поймать зверя" @click="note(catchTap(s),250)"><Icon :n="s.enemy.icon"/><small>×{{s.enemy.hp}} · {{sec(s.enemy.end-s.tick)}}</small></button>
<button class="obj trap" aria-label="Поставить ловушку" :disabled="s.armed||!!s.enemy" :style="pos(88,69,19)" @click="note(arm(s))">
 <Icon :n="s.armed?42:41"/><small>{{s.armed?'Готова':'Ловушка · '+baitPrice}}</small>
</button>
<button v-if="s.cage" class="obj cage" aria-label="Забрать клетку" :style="pos(s.cage.x,s.cage.y,21)" @click="note(perform(()=>storeCage(s)),760)">
 <Icon :n="products[s.cage.kind][2]"/><small>{{sec(s.cage.end-s.tick)}}</small>
</button>
<div id="hint">{{hint}}</div>
<footer>
<button @click="wheat=!wheat"><Icon :n="wheat?22:8"/>{{wheat?'Пшеница':'Трава'}}<b>Сменить</b></button>
<button @click="tab='shop'"><Icon :n="4"/>Животные<b>{{s.animals.length}} / 7</b></button>
<button @click="tab='road'"><Icon :n="15"/>Развитие<b>Уровни</b></button>
<button @click="dock=true;tab='cart'"><Icon :n="2"/>Рынок<b>{{s.trip?sec(s.trip):'Продать'}}</b></button>
</footer>
<Panel v-if="tab" :muted="muted" @sound="muted=!muted" :key="tab" :dock="dock && tab==='cart'" :tab="tab" :s="s" @road="tab='road'" @close="tab=null" @restart="restart"/>
</main>
</template>
