<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { album } from '../../core/gallery'
import { catalog, type Fight, type Unit } from './index'
import type { Cue } from './combat'
import { displacement } from './movement'
import { plan, snapshot, slot as id, styleOf, palette } from './fx/score'
import { frameOf } from './framing'
import Effects from './Effects.vue'
import Beast from './Beast.vue'
import Horizon from './Horizon.vue'

const props = defineProps<{
  fight: Fight; tick: number; running: boolean; cleared: boolean; replay: boolean
}>()
const speed = defineModel<number>('speed', {required:true})
const emit = defineEmits<{ pause: []; fire: [slot:number]; finish: []; close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())

const skipped=ref(false)
const effects=ref<InstanceType<typeof Effects>>()
const enabled=ref(true)
let previous=snapshot(props.fight.units)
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
  let moved=false
  for (const side of [0,1]) {
    const group = props.fight.units.filter(u => u.side === side)
    for (const row of [0,1]) {
      const line = group.filter(u => u.row === row)
      line.forEach((u,i) => {
        const x=50 + (i-(line.length-1)/2) * (line.length <= 3 ? 32 : 94/line.length)
        const y=group.length === 1 ? (side ? 25 : 75) : 50 + (side ? -1 : 1) * (row ? 38 : 16)
        const last=position.get(u)
        if(!last||last.x!==x||last.y!==y)moved=true
        position.set(u,{x,y})
      })
    }
  }
  return moved
}
layout()
const frameClass=(u:Unit)=>({
  foe:u.side, fallen:u.dead, charged:ready(u),
  alone:props.fight.units.filter(v=>v.side===u.side).length===1,
  dense:props.fight.units.filter(v=>v.side===u.side && v.row===u.row).length>3,
})
const place = (u:Unit) => position.get(u)!
const offset = (u:Unit) => ({left:place(u).x+'%',top:place(u).y+'%'})
const result = {A:'Победа', B:'Поражение', draw:'Ничья', playing:''}
const time = (t:number) => Math.ceil((900-t)/10)
const clock = (t:number) => Math.floor(time(t)/60)+':'+String(time(t)%60).padStart(2,'0')
const colors = { hit:'#ffddb0', heal:'#8bffd0', block:'#afefff', ultimate:'#fff199' }
type Flash = { key:number; cue:Cue; start:number; amount:number; delay:number; strong:boolean }
let key = 0
const pulses = shallowRef<Flash[]>([])
const banner = shallowRef<Flash>()
const attackers = shallowRef<number[]>([])
watch(()=>props.tick, t=>{
  const moved=layout()
  const frame=props.fight.cues
  if (!frame) {
    skipped.value=true
    effects.value?.reset()
    attackers.value=[]
    pulses.value=[]
    banner.value=undefined
    return
  }
  const {events,after}=plan(props.fight.units,previous,frame,t,speed.value)
  previous=after
  effects.value?.show(events,moved)
  attackers.value=events.filter(e=>e.travel).map(e=>e.source)
  const now = new Map<string, Flash>()
  for(const cue of frame) {
    const {from,to,kind,amount}=cue
    if(kind==='ultimate') {
      if(!banner.value || t-banner.value.start>=7*speed.value || (banner.value.cue.from.side && !from.side))
        banner.value = {key:key++,start:t,cue,amount,delay:0,strong:true}
      continue
    }
    const slot = id(to)+kind
    const prev = now.get(slot)
    const event=events.find(e=>e.source===id(from)&&e.target===id(to)&&e.action===(kind==='heal'?'mend':'strike'))
    const delay=enabled.value ? event?.travel??0 : 0
    const strong=!!event?.ultimate
    if(prev) {
      prev.amount+=amount
      prev.strong ||= strong
      prev.delay=Math.min(delay,prev.delay)
    }
    else now.set(slot,{key:key++,start:t,cue,amount,delay,strong})
  }
  pulses.value = [...pulses.value.filter(f=>t-f.start<8*speed.value && !now.has(id(f.cue.to)+f.cue.kind)),...now.values()]
  if(banner.value && t-banner.value.start>=9*speed.value) banner.value=undefined
})
const floats = (u:Unit) => pulses.value.filter(f=>f.cue.to===u)
const alive = (s:number)=>props.fight.units.filter(u=>u.side===s && !u.dead).length
</script>
<template>
  <dialog ref="dialog" aria-label="Арена Фелларии" :class="{paused:!running && fight.outcome==='playing', still:!enabled}" @cancel.prevent="emit('close')">
    <Horizon/>
    <div class="shade"/>
    <div v-if="enabled && banner && fight.outcome==='playing'" :key="banner.key" class="radiance"
      :style="{'--glow':palette[styleOf(banner.cue.from)][0]}" aria-hidden="true"/>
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
      <Effects ref="effects" :running="running" :enabled="enabled" :done="fight.outcome!=='playing'"/>
      <button v-for="u in fight.units" :key="id(u)" class="fighter" :data-unit="id(u)" :data-move="shift(u)?.kind"
        :aria-label="u.name+' · '+ Math.ceil(u.hp)+' HP · '+Math.floor(u.e)+' энергии'"
        :class="frameClass(u)"
        :disabled="!ready(u)" :style="offset(u)" @click="emit('fire',u.slot)">
        <span class="medal" :class="{guard:u.shields>0, lunge:attackers.includes(id(u))}">
          <img v-if="u.id<70" :src="album[u.id].src" :style="frameOf(u.id)" alt="" draggable="false"/>
          <Beast v-else :id="u.id"/>
          <i v-for="f in floats(u)" :key="f.key" class="flash" :style="{color:colors[f.cue.kind],animationDelay:f.delay+'ms'}"/>
        </span>
        <span class="gem" aria-hidden="true"/>
      </button>
      <div v-for="u in fight.units" :key="'plate'+id(u)" class="readout"
        :class="frameClass(u)"
        :data-move="shift(u)?.kind" :style="offset(u)">
        <span v-for="m in shifts.filter(item => item.unit === u)" :key="m.end" class="timer"
          :class="m.kind" :aria-label="m.action+' · '+m.label+' · '+m.seconds+' с'">
          {{m.arrow}} {{m.seconds}}с
        </span>
        <span v-if="u.dead" class="ashes" aria-hidden="true">✦</span>
        <span class="plate" :title="u.name">
          <b :class="{long:(status(u)||u.name).length>8}">{{u.dead?'✧':status(u)||u.name}}</b>
          <span class="meter health" :style="{'--hp':100*u.fraction+'%'}"><i/></span>
          <span class="meter mana"><i :style="{width:u.e+'%'}"/></span>
        </span>
        <span v-for="(f,i) in floats(u)" :key="f.key" class="float" :class="{strong:f.strong}"
          :style="{color:colors[f.cue.kind],animationDelay:f.delay+'ms',top:(shift(u) ? 23 : 5)+i*21-(floats(u).length-1)*10+'%'}">
          {{f.cue.kind==='heal'?'+':f.cue.kind==='block'?'◇':'−'}}{{Math.ceil(f.amount)}}
        </span>
      </div>
      <div v-if="banner && fight.outcome==='playing'" :key="banner.key" class="cast"
        :style="{'--glow':palette[styleOf(banner.cue.from)][0]}">
        <Beast :id="75" class="sigil"/>
        <span class="cutin">
          <img v-if="banner.cue.from.id<70" :src="album[banner.cue.from.id].src" :style="frameOf(banner.cue.from.id)" alt=""/>
          <Beast v-else :id="banner.cue.from.id"/>
        </span>
        <div><small>{{banner.cue.from.name}}</small><br>{{catalog[banner.cue.from.id][3]}}</div>
      </div>
      <div v-if="fight.outcome!=='playing'" class="verdict" :class="{instant:skipped, victory:fight.outcome==='A'}">
        <div v-if="fight.outcome==='A' && !skipped && enabled" class="crown" aria-hidden="true">
          <Beast class="sun" :id="75"/>
          <i v-for="n in 26" :key="n" :style="{'--dx':(n%2?1:-1)*(8+n*1.52)+'cqw','--dy':(-5-n*n%15)+'cqw',animationDelay:(.28+n%7*.055)+'s'}"/>
        </div>
        <strong>{{result[fight.outcome]}}</strong>
        <span>{{(tick/10).toFixed(1)}} с · {{alive(0)}} : {{alive(1)}}</span>
        <button @click="emit('close')">Вклад за бой</button>
      </div>
    </div>
    <div class="foot">
      <div class="hint">{{!running && fight.outcome==='playing'?'Пауза · ':''}}{{replay?'Повтор':manual?'Ульта · коснитесь сияющего портрета':'Автоульты'}}{{tick>=600?' · Натиск':''}}</div>
      <div class="controls">
        <button class="toggle" aria-label="Эффекты боя" :aria-pressed="enabled" title="Эффекты боя" @click="enabled=!enabled">
          <svg viewBox="0 0 28 28" aria-hidden="true" fill="currentColor"><path d="M12 4Q13 15 22 16Q13 17 12 27Q11 17 2 16Q11 15 12 4M21 0Q22 6 27 7Q22 8 21 14Q20 8 15 7Q20 6 21 0M5 2L6 5L9 6L6 7L5 10L4 7L1 6L4 5Z"/><path v-if="!enabled" stroke="currentColor" stroke-width="2" d="M3 3L25 25"/></svg>
        </button>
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
.clock{text-shadow:0 0 14px #ff99385e;color:#ffe6ad;font-size:28px}
.count{font-size:18px;color:#9cfbe6}
.count i{width:10px;height:10px;transform:rotate(45deg);background:currentColor;box-shadow:0 0 10px}
.red,.late{color:#ff997c}
.radiance{position:absolute;inset:0;pointer-events:none;animation:surge .81s both;
  background:radial-gradient(ellipse 65% 51% at center,transparent 46%,var(--glow) 128%),linear-gradient(90deg,var(--glow),transparent 3% 97%,var(--glow));mix-blend-mode:screen}
@keyframes surge{0%{opacity:0}18%{opacity:.38}34%{opacity:.24}to{opacity:0}}
.timeline{position:relative;height:2px;background:#96856355;margin:0 6%}
.timeline i{display:block;height:100%;background:linear-gradient(90deg,#bea271,#ffeab3);box-shadow:0 0 8px #ffdb76}
.stage{position:relative;margin:6px 0;flex:1;container-type:size}
.cast,.verdict{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}
.fighter,.readout{width:min(26cqw,18cqh);aspect-ratio:1;position:absolute;transform:translate(-50%,-50%);padding:0;border:0;background:none;opacity:1;transition:top .25s,left .25s;--accent:#92ffe0;--bar:#40d9aa;--gem:#266454;color:#fff3da;cursor:default}
.foe{--accent:#ffba99;--bar:#ff7452;--gem:#aa3a3b}
.alone{width:min(40cqw,33cqh)}
.dense{width:min(16.8cqw,17cqh)}
.readout{z-index:4;pointer-events:none;text-align:center}
.gem{position:absolute;top:-4%;left:45%;width:10%;aspect-ratio:1;transform:rotate(45deg);background:linear-gradient(135deg,#fff 4%,var(--accent) 28%,var(--gem) 80%);border:1px solid #ffe4a3;box-shadow:0 0 0 2px #503024,0 0 0 3px #c99d5d,0 0 8px 3px #130c1f}
.medal{position:absolute;inset:0 3% 6%;border-radius:50%;overflow:hidden;background:#162431;box-shadow:0 0 0 1px #472918,0 0 0 2px #ffdf9e,0 0 0 4px #4e352c,0 -1px 0 5px #e7b367,0 1px 0 5px #997344,0 8px 16px 6px #02091ab3}
.medal:after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 2px #130d27b0,inset 0 -10px 16px #150e27af}
.cutin .beast{border-radius:0}
.cutin img,.medal img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 6%;transform:scale(1.35);transform-origin:50% 24%}
.guard{outline:3px double #93ecff;outline-offset:5px;box-shadow:0 0 14px 4px #8ae2ff}
.plate{position:absolute;left:0;display:block;bottom:-7%;width:100%;background:linear-gradient(#0a101eda,#070b19 55%);border:1px solid #a38965;border-radius:7px;padding:1px 3px 3px;box-shadow:0 3px 6px #040b19b3}
.plate b{font:600 clamp(10px,3.2cqw,15px)/1.25 Georgia;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.meter{display:block;height:5px;margin:2px 0 0;background:#323443;border-radius:4px;overflow:hidden}
.meter i{display:block;height:100%;background:linear-gradient(var(--accent),var(--bar));transition:width .12s linear}
.health{position:relative}
.health:before,.health i{position:absolute;inset:0 auto 0 0;width:var(--hp)}
.health:before{content:"";background:#fff0ac;transition:width .28s .15s ease-out}
.mana{height:3px}
.mana i{background:#79baff}
button.charged{cursor:pointer;z-index:2}
.charged .medal{animation:shine .65s alternate infinite;outline:2px solid #ffe786;outline-offset:5px}
.charged .mana i{background:#ffe26d}
.fallen .gem,.fallen .medal,.fallen .plate{opacity:.22;filter:grayscale(1);transition:opacity .6s,filter .6s}
.fallen .medal{animation:fall .6s both}
.float,.flash,.cast{position:absolute;pointer-events:none}
.float{left:50%;z-index:4;font:800 clamp(15px,4.85cqw,25px)/1 Georgia;animation:rise .57s both;white-space:nowrap;
  -webkit-text-stroke:3px #241124;paint-order:stroke fill;text-shadow:0 2px 2px #10091c,0 0 4px #10091c}
.float.strong{font-size:clamp(19px,6.1cqw,32px);text-shadow:0 2px 2px #10091c,0 0 7px #ff8933}
.flash{inset:0;background:radial-gradient(transparent 8%,currentColor);animation:spark .27s both;mix-blend-mode:screen}
.cast{z-index:5;height:min(13%,23cqw);width:100%;display:flex;align-items:center;justify-content:center;gap:3cqw;
  background:linear-gradient(90deg,transparent,#101731f7 19% 75%,transparent);
  animation:cast .92s both;font:bold clamp(15px,4.9cqw,25px) Georgia;text-shadow:0 2px 3px #000;color:#ffedc1}
.cast:before,.cast:after{position:absolute;content:"";inset:0 0 auto;height:2px;background:linear-gradient(90deg,transparent,var(--glow) 14%,#ffebb4 52%,var(--glow) 83%,transparent)}
.cast:after{top:auto;bottom:0}
.cast .sigil{position:absolute;left:4%;width:29%;aspect-ratio:1;border-radius:50%;height:auto;mix-blend-mode:screen;animation:turn 4s linear infinite}
.cutin{position:relative;width:min(24cqw,15cqh);aspect-ratio:1;overflow:hidden;clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)}
.cast div{position:relative;width:57%;line-height:1.08;text-shadow:0 0 11px var(--glow),0 2px 4px #060814}
.cast small{letter-spacing:1.4px;font:600 clamp(10px,3cqw,14px) system-ui;color:#fffbec}
@keyframes turn{to{rotate:360deg}}
.verdict{z-index:6;width:100%;text-align:center;padding:20px;background:linear-gradient(90deg,#091322a8,#080f20f5,#091322a8);border-block:1px solid #e5c288;display:grid;justify-items:center;gap:10px}
.verdict:not(.instant){animation:reveal .55s both}
.verdict.victory{background:linear-gradient(90deg,#14203caa,#061530fa 28% 72%,#14203caa);box-shadow:0 0 42px #d1934659}
.crown{position:absolute;top:0;left:50%;width:0;height:0;pointer-events:none}
.crown .sun{width:min(14cqw,55px);height:min(14cqw,55px);display:block;translate:-50% -50%;mix-blend-mode:screen;animation:turn 15s linear infinite;box-shadow:0 0 20px #ffb74788}
.crown i{position:absolute;left:0;top:0;background:#fff7ad;width:3px;height:5px;rotate:35deg;box-shadow:0 0 8px 2px #ffa930;animation:scatter 1.3s both}
@keyframes reveal{0%,32%{opacity:0;scale:.92}to{opacity:1;scale:1}}
@keyframes scatter{0%{opacity:0}20%{opacity:1}100%{translate:var(--dx) var(--dy);opacity:0}}
.verdict strong{font:bold 32px Georgia;color:#ffdf97;text-shadow:0 0 18px #ffc44380;margin-top:5px}
.verdict button,.controls button[aria-pressed=true]{background:linear-gradient(#ffdfa2,#daab65);border-color:#fff2be;color:#251c20}
.foot{flex-direction:column;padding:0 5% max(12px,env(safe-area-inset-bottom));gap:7px}
.hint{font-size:12px;color:#efd5a8}
.controls{width:100%;gap:6px}
.controls button{flex:1;border-color:#9b805b;background:linear-gradient(#1a2940,#0b1526);padding:3px;white-space:nowrap;font:600 clamp(12px,3.65cqw,17px) system-ui}
.controls button:disabled{color:#bbb5ae;border-color:#564f52}
.controls button.toggle{flex:none;width:44px;display:grid;place-items:center}
.controls button.toggle[aria-pressed=true]{background:radial-gradient(#27434d,#0d2134);color:#ffe19f;border-color:#ae9258}
.toggle svg{width:23px;filter:drop-shadow(0 0 4px #ffc15b74)}
.controls button.toggle[aria-pressed=false]{color:#aba9ba}
.still *,.still *:before{animation:none!important;transition:none!important}
.still .float{transform:translateX(-50%)}
.still .flash,.still .ashes,.still .crown,.still .radiance{display:none}
.controls small{font-size:clamp(8px,2.5cqw,11px);letter-spacing:0}
.dense .plate b{font-size:clamp(10px,2.7cqw,13px);letter-spacing:-.2px}
.dense .plate b.long{width:136%;margin-left:-18%;transform:scaleX(.73)}
.paused .moves ~ .cast{display:none}
.stage:has(.cast) .moves{opacity:0}
.paused .stage:has(.cast) .moves{opacity:1}
.dense .float{font-size:clamp(12px,3.9cqw,20px)}
.dense .timer{top:-23%;right:0}
.dense .plate b{height:1.25em}
.dense .plate{padding-bottom:2px}
@media(max-height:650px){
  .dense .float{font-size:clamp(11px,3.6cqw,16px)}
  .dense .meter{height:3px}
  .dense .timer{font-size:9px}
}
.moves{position:absolute;z-index:5;left:50%;top:50%;transform:translate(-50%,-50%);max-height:11cqh;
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
[data-move=forced]{transition:top .38s cubic-bezier(.13,.78,.33,1.17),left .31s ease-out}
[data-move=dash]{transition:top .17s ease-in,left .17s ease-in}
[data-move=assist]{transition:top .33s ease-in-out,left .33s ease-in-out}
.fighter{--dy:-1}
.fighter.foe{--dy:1}
.lunge{animation:thrust .14s ease-out}

.ashes{pointer-events:none;position:absolute;left:48%;top:40%;color:#ffe397;animation:dust .7s both}
@keyframes dust{0%{opacity:0}24%{opacity:1;text-shadow:0 0 9px #fff}to{opacity:0;translate:0 -20px;text-shadow:-28px -16px 1px #fa6,25px -30px 2px #ffd599,17px 12px 0 #ffa,-21px 19px 1px #f98}}
@keyframes thrust{40%{translate:0 calc(var(--dy)*11%);scale:1.06}}
.paused *{animation-play-state:paused!important}
@keyframes fall{to{transform:scale(.7) rotate(-12deg)}}
@keyframes rise{from{transform:translate(-50%,30%) scale(.55);opacity:0}15%{transform:translate(-50%,-20%) scale(1.18);opacity:1}35%,65%{transform:translate(-50%,-58%);opacity:1}to{transform:translate(-50%,-118%);opacity:0}}
@keyframes spark{0%{opacity:0}18%{opacity:.34}100%{opacity:0}}
@keyframes shine{to{box-shadow:0 0 20px 10px #ffdc57}}
@keyframes cast{0%{opacity:0;translate:-15%}18%,78%{opacity:1;translate:0}100%{opacity:0;translate:12%}}
@media(prefers-reduced-motion:reduce){.controls button.toggle,.flash,.ashes,.crown,.radiance{display:none}dialog *,dialog *:before{animation:none!important;transition:none!important}.float{transform:translateX(-50%)}}
@media(max-height:500px){dialog{width:min(100vw,500px);overflow:auto} .stage{min-height:360px}}
</style>
