<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { album } from '../../core/gallery'
import { catalog, type Fight, type Unit } from './index'
import type { Cue } from './combat'
import { displacement } from './movement'
import Beast from './Beast.vue'
import Horizon from './Horizon.vue'

const props = defineProps<{
  fight: Fight; tick: number; running: boolean; cleared: boolean; replay: boolean
}>()
const speed = defineModel<number>('speed', {required:true})
const emit = defineEmits<{ pause: []; fire: [slot:number]; finish: []; close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())

const id = (u: Unit) => u.side * 5 + u.slot
const status = (u: Unit) => u.has('sleep') ? 'Сон' : u.has('stun') ? 'Стан' : u.has('air') ? 'В воздухе'
  : u.has('mute') ? 'Немота' : u.has('lock') ? 'Блок' : u.has('disarm') ? 'Без оружия' : ''
const manual = props.fight.input.manual && !props.replay
function ready(u: Unit) {
  return manual && !u.side && !u.dead && u.e >= 100 && u.ready <= props.tick + 1 &&
    !['sleep','stun','air','mute','lock'].some(k=>u.has(k)) && props.fight.outcome === 'playing'
}
const shifts = computed(() => {
  const tick = props.tick
  if (props.fight.outcome !== 'playing') return []
  return props.fight.units.map(u => displacement(u, tick))
    .filter(m => m !== undefined).sort((a,b) => b.end - a.end)
})
const shift = (u:Unit) => shifts.value.find(m => m.unit === u)
const position = new Map<Unit, {x:number;y:number}>()
function layout() {
  for (const side of [0,1]) {
    const group = props.fight.units.filter(u => u.side === side)
    for (const row of [0,1]) {
      const line = group.filter(u => u.row === row)
      line.forEach((u,i) => position.set(u,{
        x: 50 + (i-(line.length-1)/2) * (line.length <= 3 ? 32 : 94/line.length),
        y: group.length === 1 ? (side ? 25 : 75) : 50 + (side ? -1 : 1) * (row ? 38 : 16),
      }))
    }
  }
}
layout()
const place = (u:Unit) => position.get(u)!
const offset = (u:Unit) => ({left:place(u).x+'%',top:place(u).y+'%'})
const result = {A:'Победа', B:'Поражение', draw:'Ничья', playing:''}
const time = (t:number) => Math.ceil((900-t)/10)
const clock = (t:number) => Math.floor(time(t)/60)+':'+String(time(t)%60).padStart(2,'0')
const colors = { hit:'#ffd0a3', heal:'#73ffd5', block:'#a7e2ff', ultimate:'#fff199' }
type Flash = { key:number; cue:Cue; start:number; amount:number }
let key = 0
const pulses = shallowRef<Flash[]>([])
const banner = shallowRef<Flash>()
const projectiles = shallowRef<Flash[]>([])
function path({from,to}:Cue) {
  const a=place(from), b=place(to)
  return 'M'+a.x+' '+a.y+' Q'+((a.x+b.x)/2+(from.side?6:-6))+' '+((a.y+b.y)/2)+' '+b.x+' '+b.y
}
watch(()=>props.tick, t=>{
  layout()
  if (!props.fight.cues) {
    projectiles.value=[]
    pulses.value=[]
    return
  }
  const frame=props.fight.cues
  const now = new Map<string, Flash>()
  const shots = projectiles.value.filter(f=>t-f.start < 2*speed.value)
  const sources = new Set<number>()
  for(const cue of frame) {
    const {from,to,kind,amount}=cue
    if(kind==='ultimate') {
      if(!banner.value || t-banner.value.start>=7*speed.value || (banner.value.cue.from.side && !from.side))
        banner.value = {key:key++,start:t,cue,amount}
      continue
    }
    const slot = id(to)+kind
    const prev = now.get(slot)
    if(prev) prev.amount+=amount
    else now.set(slot,{key:key++,start:t,cue,amount})
    if(from!==to && !sources.has(id(from)) && kind!=='heal') {
      sources.add(id(from))
      shots.push({key:key++,start:t,cue,amount})
    }
  }
  projectiles.value = shots.slice(-12)
  pulses.value = [...pulses.value.filter(f=>t-f.start<6*speed.value && !now.has(id(f.cue.to)+f.cue.kind)),...now.values()]
  if(banner.value && t-banner.value.start>=9*speed.value) banner.value=undefined
})
const floats = (u:Unit) => pulses.value.filter(f=>f.cue.to===u)
const alive = (s:number)=>props.fight.units.filter(u=>u.side===s && !u.dead).length
</script>
<template>
  <dialog ref="dialog" aria-label="Арена Фелларии" :class="{paused:!running && fight.outcome==='playing'}" @cancel.prevent="emit('close')">
    <Horizon/>
    <div class="shade"/>
    <div class="top">
      <button aria-label="Закрыть арену" @click="emit('close')">‹</button>
      <div class="count"><i/> {{alive(0)}}</div>
      <div class="clock" :class="{late:tick>=600}">{{clock(tick)}}</div>
      <div class="count red">{{alive(1)}} <i/></div>
      <button v-if="fight.outcome==='playing'" :aria-label="running?'Пауза':'Продолжить'" @click="emit('pause')">
        <svg viewBox="0 0 24 24" fill="currentColor"><path :d="running?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3l14 9-14 9z'"/></svg>
      </button>
      <span v-else/>
    </div>
    <div class="timeline"><i :style="{width:(900-tick)/9+'%'}"/></div>
    <div class="stage" :data-tick="tick">
      <div v-if="shifts.length" class="moves" aria-label="Смена ряда">
        <div v-for="m in shifts" :key="id(m.unit)" :class="m.kind">
          <b>{{m.action}}</b> {{m.label}}
        </div>
      </div>
      <div v-else class="seal" :class="{late:tick>=600}">{{tick>=600?'✦':'⚔'}}</div>
      <button v-for="u in fight.units" :key="id(u)" class="fighter" :data-unit="id(u)" :data-move="shift(u)?.kind"
        :aria-label="u.name+' · '+ Math.ceil(u.hp)+' HP · '+Math.floor(u.e)+' энергии'"
        :class="{foe:u.side, fallen:u.dead, charged:ready(u), alone:fight.units.filter(v=>v.side===u.side).length===1,
          dense:fight.units.filter(v=>v.side===u.side && v.row===u.row).length>3}"
        :disabled="!ready(u)" :style="offset(u)" @click="emit('fire',u.slot)">
        <span class="medal" :class="{guard:u.shields>0, lunge:projectiles.some(f=>f.cue.from===u),
            hurt:floats(u).some(f=>f.cue.kind==='hit' && tick-f.start<2*speed)}">
          <img v-if="u.id<70" :src="album[u.id].src" alt="" draggable="false"/>
          <Beast v-else :id="u.id"/>
          <i v-for="f in floats(u)" :key="f.key" class="flash" :style="{background:colors[f.cue.kind]}"/>
        </span>
        <span v-for="m in shifts.filter(item => item.unit === u)" :key="m.end" class="timer"
          :class="m.kind" :aria-label="m.action+' · '+m.label+' · '+m.seconds+' с'">
          {{m.arrow}} {{m.seconds}}с
        </span>
        <span v-if="u.dead" class="ashes" aria-hidden="true">✦</span>
        <span class="plate" :title="u.name">
          <b :class="{long:(status(u)||u.name).length>8}">{{u.dead?'✧':status(u)||u.name}}</b>
          <span class="meter"><i :style="{width:100*u.fraction+'%'}"/></span>
          <span class="meter mana"><i :style="{width:u.e+'%'}"/></span>
        </span>
        <span v-for="(f,i) in floats(u)" :key="f.key" class="float" :style="{color:colors[f.cue.kind],top:(shift(u) ? 36 : 12)+i*21+'%'}">
          {{f.cue.kind==='heal'?'+':f.cue.kind==='block'?'◇':'−'}}{{Math.ceil(f.amount)}}
        </span>
      </button>
      <svg class="shots" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path v-for="f in projectiles" :key="f.key" :d="path(f.cue)" pathLength="100"
          :stroke="f.cue.from.side?'#ffaf83':'#a3ffed'"/>
      </svg>
      <div v-if="banner && fight.outcome==='playing'" :key="banner.key" class="cast" :class="{enemy:banner.cue.from.side}">
        <img v-if="banner.cue.from.id<70" :src="album[banner.cue.from.id].src" alt=""/>
        <Beast v-else :id="banner.cue.from.id"/>
        <div><small>{{banner.cue.from.name}}</small><br>{{catalog[banner.cue.from.id][3]}}</div>
      </div>
      <div v-if="fight.outcome!=='playing'" class="verdict">
        <strong>{{result[fight.outcome]}}</strong>
        <span>{{(tick/10).toFixed(1)}} с · {{alive(0)}} : {{alive(1)}}</span>
        <button @click="emit('close')">Вклад за бой</button>
      </div>
    </div>
    <div class="foot">
      <div class="hint">{{!running && fight.outcome==='playing'?'Пауза · ':''}}{{replay?'Повтор':manual?'Ульта · коснитесь сияющего портрета':'Автоульты'}}{{tick>=600?' · Натиск':''}}</div>
      <div class="controls">
        <button v-for="s in [1,2,4]" :key="s" :aria-pressed="speed===s" :disabled="s===4&&!cleared"
          :title="s===4&&!cleared?'После первого акта':undefined" @click="speed=s">×{{s}}<small v-if="s===4&&!cleared"> Акт I</small></button>
        <button v-if="fight.outcome==='playing'" @click="emit('finish')">Итог »</button>
        <button v-else @click="emit('close')">Закрыть</button>
      </div>
    </div>
  </dialog>
</template>
<style scoped>
dialog{position:fixed;inset:0;padding:0;border:0;margin:auto;background:#0a1325;color:#fff0d3;width:min(100vw,68dvh,530px);height:100dvh;max-height:100dvh;max-width:none;overflow:hidden;isolation:isolate;container-type:inline-size}
dialog[open]{display:flex;flex-direction:column}
dialog::backdrop{background:#050d1aee}
.shade{position:absolute;inset:0;background:linear-gradient(#050b1ceb,transparent 24%,transparent 80%,#050b1c),radial-gradient(transparent 43%,#0b0a235e)}
button{color:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.top,.controls,.foot{position:relative;display:flex;justify-content:space-between;align-items:center}
.top{padding:max(env(safe-area-inset-top),8px) 4cqw 4px}
.top button,.top>span{display:grid;place-items:center;background:none;width:44px;border:0;font:38px/1 Georgia;padding:0}
.top svg{width:21px}
.clock,.count{font:700 23px Georgia;font-variant-numeric:tabular-nums;display:flex;align-items:center;gap:9px}
.clock{color:#ffe6ad;font-size:28px}
.count{font-size:18px;color:#9cfbe6}
.count i{width:10px;height:10px;transform:rotate(45deg);background:currentColor;box-shadow:0 0 10px}
.red,.late{color:#ff997c}
.timeline{position:relative;height:2px;background:#96856355;margin:0 6%}
.timeline i{display:block;height:100%;background:linear-gradient(90deg,#bea271,#ffeab3);box-shadow:0 0 8px #ffdb76}
.stage{position:relative;margin:6px 0;flex:1;container-type:size}
.seal,.cast,.verdict{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}
.seal{display:grid;place-items:center;width:9cqw;aspect-ratio:1;border-radius:50%;border:1px solid #e8c187;background:#211930e6;box-shadow:0 0 0 4px #25142880,0 0 0 5px #f9df9f88;font:5cqw Georgia}
button.fighter{width:min(26cqw,18cqh);aspect-ratio:1;position:absolute;transform:translate(-50%,-50%);padding:0;border:0;background:none;opacity:1;transition:top .25s,left .25s;--accent:#92ffe0;--bar:#40d9aa;--gem:#266454;color:#fff3da;cursor:default}
button.foe{--accent:#ffba99;--bar:#ff7452;--gem:#aa3a3b}
button.alone{width:min(40cqw,33cqh)}
button.dense{width:min(16.8cqw,17cqh)}
.medal{position:absolute;inset:0 3% 6%;border-radius:50%;overflow:hidden;background:#162431;box-shadow:0 0 0 2px #f1c77f,0 0 0 4px #442d32,0 0 0 5px #c49c61,0 8px 18px 6px #02091ab3}
.medal:after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 2px #130d27b0,inset 0 -10px 16px #150e27af}
.medal img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 6%;transform:scale(1.35);transform-origin:50% 24%}
.guard{outline:3px double #93ecff;outline-offset:5px;box-shadow:0 0 14px 4px #8ae2ff}
.plate{position:absolute;display:block;bottom:-7%;width:100%;background:linear-gradient(#0a101eda,#070b19 55%);border:1px solid #a38965;border-radius:7px;padding:1px 3px 3px;box-shadow:0 3px 6px #040b19b3}
.plate b{font:600 clamp(10px,3.2cqw,15px)/1.25 Georgia;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.meter{display:block;height:5px;margin:2px 0 0;background:#323443;border-radius:4px;overflow:hidden}
.meter i{display:block;height:100%;background:linear-gradient(var(--accent),var(--bar));transition:width .12s linear}
.mana{height:3px}
.mana i{background:#79baff}
button.charged{cursor:pointer;z-index:2}
.charged .medal{animation:shine .65s alternate infinite;outline:2px solid #ffe786;outline-offset:5px}
.charged .mana i{background:#ffe26d}
.fallen .medal,.fallen .plate{opacity:.22;filter:grayscale(1);transition:opacity .6s,filter .6s}
.fallen .medal{animation:fall .6s both}
.float,.flash,.shots,.cast{position:absolute;pointer-events:none}
.float{left:50%;z-index:4;font:bold clamp(15px,5cqw,24px) Georgia;animation:rise .55s .05s both;text-shadow:0 2px 2px #10091c,0 0 3px #10091c,0 0 4px #10091c}
.flash{inset:0;animation:spark .24s both;mix-blend-mode:screen}
.shots{inset:0;width:100%;height:100%;overflow:visible;z-index:3}
.shots path{stroke-width:.62;fill:none;stroke-dasharray:30 110;animation:trail .2s both;stroke-linecap:round;filter:drop-shadow(0 0 3px currentColor)}
.cast{z-index:5;background:linear-gradient(90deg,transparent,#123a45 22%,#09202ff5 71%,transparent);border-block:1px solid #ffde94;height:14%;width:100%;display:flex;align-items:center;justify-content:center;gap:3cqw;animation:cast .9s both;font:bold 4.7cqw Georgia;text-shadow:0 2px 3px #000}
.cast.enemy{background:linear-gradient(90deg,transparent,#622942 22%,#321931f5 71%,transparent)}
.cast img,.cast svg{width:23cqw;height:135%;object-fit:cover;object-position:50% 13%;clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)}
.cast div{max-width:64%;line-height:1.1}
.verdict{z-index:6;width:100%;text-align:center;padding:20px;background:linear-gradient(90deg,#091322a8,#080f20f5,#091322a8);border-block:1px solid #e5c288;display:grid;justify-items:center;gap:10px}
.verdict strong{font:32px Georgia}
.verdict button,.controls button[aria-pressed=true]{background:linear-gradient(#ffdfa2,#daab65);border-color:#fff2be;color:#251c20}
.foot{flex-direction:column;padding:0 5% max(12px,env(safe-area-inset-bottom));gap:7px}
.hint{font-size:12px;color:#efd5a8}
.controls{width:100%;gap:6px}
.controls button{flex:1;border-color:#9b805b;background:#111e31;padding:3px;white-space:nowrap}
.controls button:disabled{color:#bbb5ae;border-color:#564f52}
.controls small{font-size:10px;letter-spacing:0}
.dense .plate b{font-size:clamp(10px,2.7cqw,13px);letter-spacing:-.2px}
.dense .plate b.long{width:136%;margin-left:-18%;transform:scaleX(.73)}
.paused .moves ~ .cast{display:none}
.moves{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-height:11cqh;
  width:94%;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#caba8e transparent;
  background:linear-gradient(90deg,transparent,#0c1624f2 12% 88%,transparent);
  text-align:center;font-size:clamp(11px,3.2cqw,14px);line-height:min(5.2cqh,21px);color:#fff9ea}
.moves b{color:var(--move);font-weight:600;margin-right:5px}
.forced{--move:#ffb18d}
.dash{--move:#8de6ff}
.assist{--move:#9df4c1}
.timer{position:absolute;top:-10%;right:0;line-height:1.3;color:var(--move);border:1px solid;
  padding:0 3px;background:#0b1728;border-radius:8px;font:bold clamp(10px,3cqw,13px) system-ui;
  box-shadow:0 2px 4px #0009;pointer-events:none}
button[data-move=forced]{transition:top .38s cubic-bezier(.13,.78,.33,1.17),left .31s ease-out}
button[data-move=dash]{transition:top .17s ease-in,left .17s ease-in}
button[data-move=assist]{transition:top .33s ease-in-out,left .33s ease-in-out}
.fighter{--dy:-1;--back:1}
.fighter.foe{--dy:1;--back:-1}
.lunge{animation:thrust .19s ease-out}
.hurt:not(.lunge){animation:recoil .2s .07s ease-out}
.ashes{pointer-events:none;position:absolute;left:48%;top:40%;color:#ffe397;animation:dust .7s both}
@keyframes dust{0%{opacity:0}24%{opacity:1;text-shadow:0 0 9px #fff}to{opacity:0;translate:0 -20px;text-shadow:-28px -16px 1px #fa6,25px -30px 2px #ffd599,17px 12px 0 #ffa,-21px 19px 1px #f98}}
@keyframes thrust{40%{translate:0 calc(var(--dy)*11%);scale:1.06}}
@keyframes recoil{30%{translate:-2px calc(var(--back)*5%)}60%{translate:2px 0}}
.paused *{animation-play-state:paused!important}
@keyframes fall{to{transform:scale(.7) rotate(-12deg)}}
@keyframes trail{from{stroke-dashoffset:30}to{stroke-dashoffset:-100}}
@keyframes rise{from{transform:translate(-50%,0)}65%{opacity:1}to{transform:translate(-50%,-125%);opacity:0}}
@keyframes spark{0%,30%{opacity:0}45%{opacity:.88}100%{opacity:0}}
@keyframes shine{to{box-shadow:0 0 20px 10px #ffdc57}}
@keyframes cast{0%{opacity:0;translate:-15%}18%,78%{opacity:1;translate:0}100%{opacity:0;translate:12%}}
@media(prefers-reduced-motion:reduce){.shots,.flash,.ashes{display:none}dialog *{animation:none!important;transition:none!important}.float{transform:translateX(-50%)}}
@media(max-height:500px){dialog{width:min(100vw,500px);overflow:auto} .stage{min-height:360px}}
</style>
