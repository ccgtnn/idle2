<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {art,wingArt} from './assets'
import {hint,nextSteps,type Trail} from './trails'
const p=defineProps<{t:Trail,path:number[],wing:number,name:string}>()
const emit=defineEmits<{move:[j:number]}>()
const route=computed(()=>[p.t.start,...p.path])
const current=computed(()=>route.value.at(-1)!)
const steps=computed(()=>nextSteps(p.t,p.path))
const finished=computed(()=>current.value===p.t.end)
const clue=ref(-1),notice=ref('')
const points=computed(()=>route.value.map(j=>(j%p.t.size+.5)*100+','+(Math.floor(j/p.t.size)+.5)*100).join(' '))
watch(()=>[p.t,p.path.length],()=>{clue.value=-1;notice.value=''})
function help(){
 const j=hint(p.t,p.path)
 if(j!==undefined){clue.value=j;notice.value='Следующий цветок отмечен звездой.';return}
 const correct:number[]=[]
 for(const cell of p.path){
  if(hint(p.t,correct)!==cell)break
  correct.push(cell)
 }
 clue.value=correct.at(-1)??p.t.start
 notice.value='Тупик. Вернись на звезду и попробуй другой путь.'
}
function move(j:number){
 if(j===current.value)return
 if(route.value.includes(j)||steps.value.includes(j))emit('move',j)
 else if(p.t.stones.includes(j))notice.value='Шипы преграждают путь.'
 else if(j===p.t.end&&p.path.length<p.t.length-2)notice.value='Сначала посети все цветы.'
 else notice.value='Выбирай соседний цветок по горизонтали или вертикали.'
}
let pointer=-1
function down(e:PointerEvent,j:number){
 if(!e.isPrimary||e.button!==0)return
 pointer=e.pointerId
 ;(e.currentTarget as HTMLElement).setPointerCapture(pointer)
 move(j)
}
function drag(e:PointerEvent){
 if(pointer!==e.pointerId||!e.buttons)return
 const rect=(e.currentTarget as HTMLElement).getBoundingClientRect()
 const x=(e.clientX-rect.left)*p.t.size/rect.width,y=(e.clientY-rect.top)*p.t.size/rect.height
 if(x<0||y<0||x>=p.t.size||y>=p.t.size||Math.hypot(x%1-.5,y%1-.5)>.47)return
 const j=Math.floor(y)*p.t.size+Math.floor(x)
 if(steps.value.includes(j)||route.value.at(-2)===j)move(j)
}
function label(j:number){
 const what=j===p.t.end?'Ловушка':p.t.stones.includes(j)?'Шипы':j===p.t.start?'Старт':'Цветок'
 return what+' '+(j+1)+(current.value===j?' · '+p.name:clue.value===j?' · подсказка':'')
}
</script>
<template>
 <section class="flight-board">
  <div class="trail" :style="{'--n':t.size}" @pointermove="drag" @pointerup="pointer=-1" @pointercancel="pointer=-1" @contextmenu.prevent>
   <svg :viewBox="'0 0 '+t.size*100+' '+t.size*100" aria-hidden="true">
    <polyline :points="points" fill="none" stroke="var(--tone)" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
   </svg>
   <button v-for="(_,j) in t.size*t.size" :key="j" :data-cell="j" :aria-label="label(j)"
    :class="{near:steps.includes(j),passed:route.includes(j),here:current===j,thorn:t.stones.includes(j),goal:t.end===j}"
    @pointerdown="down($event,j)" @click="!$event.detail&&move(j)">
    <img v-if="current===j" class="moth" :src="wingArt(wing)" alt="">
    <img v-else-if="j===t.end" :src="art('wing',11)" alt="">
    <svg v-else-if="t.stones.includes(j)" viewBox="0 0 48 48" class="bramble" aria-hidden="true">
     <g fill="#793c51" stroke="#d6848a" stroke-width="1.4" stroke-linejoin="round">
      <path d="M7 37Q21 38 31 20L25 12L35 15L43 6Q39 26 28 32L29 41L21 36Q12 40 7 37Z"/>
      <path d="M41 39Q21 30 17 21L23 13L14 17L6 8Q9 22 15 27L7 31L19 31Q29 38 41 39Z"/>
     </g>
    </svg>
    <span v-else-if="route.includes(j)" class="visited"></span>
    <svg v-else class="floret" viewBox="-25 -25 50 50" aria-hidden="true">
     <ellipse v-for="n in 6" :key="n" rx="5.6" ry="10.6" cy="-10.5" :transform="'rotate('+n*60+')'"/>
     <circle r="6" fill="#ffcf68" stroke="#66442a" stroke-width="2"/>
    </svg>
    <span v-if="clue===j" class="star">★</span>
   </button>
  </div>
  <div class="controls">
   <button class="secondary" :disabled="!path.length" @click="move(route.at(-2)!)">↶ Шаг</button>
   <button class="secondary" :disabled="!path.length" @click="move(t.start)">Заново</button>
   <button class="secondary" :disabled="finished" @click="help">✧ Подсказка</button>
  </div>
  <small aria-live="polite">{{finished?'Все цветы посещены. Бабочка в ловушке!':notice||(!steps.length?'Тупик. Нажми на пройденную точку, чтобы вернуться.':path.length===t.length-2?'Лети в ловушку!':'Посети каждый цветок один раз и заверши путь в ловушке. Нажимай на соседние цветы или веди пальцем.')}}</small>
 </section>
</template>
<style scoped>
.trail{aspect-ratio:1;max-width:340px;margin:auto;position:relative;isolation:isolate;display:grid;grid-template-columns:repeat(var(--n),1fr);grid-template-rows:repeat(var(--n),1fr);border-radius:20px;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,#253e45,#0c242c 75%);box-shadow:0 0 0 1px #b0c9a659,inset 0 0 22px #020f1d91;touch-action:none;user-select:none;-webkit-user-select:none}
.trail>svg{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 0 4px var(--tone));pointer-events:none}
.trail button{position:relative;padding:0;min-width:0;min-height:0;border:0;background:none;display:grid;place-items:center;isolation:isolate;touch-action:none}
.trail button:before{content:'';position:absolute;inset:7%;border-radius:34%;background:#74a1a215;border:1px solid #b3e2d42e;z-index:-1}
.trail button.thorn:before{background:#200e1b4f;border:0}
.trail button.near:before,.trail button:focus-visible:before{background:color-mix(in srgb,var(--tone) 17%,transparent);border-color:var(--tone)}
.trail button.passed:before{border-color:transparent;background:none}
.trail button.here:before{background:radial-gradient(closest-side,#173032 66%,transparent);inset:0}
.trail button>*{position:absolute;pointer-events:none}
.trail button img{width:76%;height:76%;object-fit:contain}
.trail button .moth{width:96%;height:96%;filter:drop-shadow(0 2px 3px #111d)}
.floret{width:42%;fill:#a3c2bb}
.near .floret{fill:#fff5cc;filter:drop-shadow(0 1px 4px #fbbf5059)}
.bramble{width:65%}
.visited{width:18%;aspect-ratio:1;background:var(--tone);border-radius:50%;box-shadow:0 0 0 3px #26403c}
.star{font-size:24px;color:#ffe879;top:-5%;right:3%;text-shadow:0 1px 3px #15150e,0 0 6px #a06423}
.controls{display:flex;gap:5px;margin:10px 0 5px}
.controls button{flex:auto;padding:6px 3px;min-height:36px;font-size:13px}
.flight-board small{min-height:32px}
</style>
