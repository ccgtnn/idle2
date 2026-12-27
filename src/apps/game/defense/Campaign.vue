<script setup lang="ts">
import {computed,ref} from 'vue'
import {lastStage,perRegion,territories} from '../../../core/territories'
import type {Hero,Mastery} from '../../../modules/defense'
import {routes} from './routes'
import TrailMark from './TrailMark.vue'
import Battle from './Battle.vue'
import mage from './defense-mage.webp'
import artillery from './defense-artillery.webp'
import bomber from './defense-bomber.webp'
import fairy from './defense-fairy.webp'
import ranger from './defense-ranger.webp'


const props=defineProps<{team:Hero[],cleared:number,atlas?:string,trial?:boolean,preview?:boolean,mastery?:Mastery,saveMastery?:(data:Mastery)=>Promise<void>,save?:(stage:number)=>Promise<void>}>()
defineEmits<{close:[]}>()
const region=ref(Math.floor(Math.min(lastStage-1,props.cleared)/perRegion))
const chosen=ref(0),battle=ref(0)
const route=computed(()=>routes[region.value])
const stages=computed(()=>route.value.points.map(([x,y],i)=>{
 const id=region.value*perRegion+i+1
 return {id,x,y,boss:id%perRegion===0,done:id<=props.cleared,locked:!props.trial&&!props.preview&&id>props.cleared+1}
}))
function back(){
 if(battle.value===props.cleared&&props.cleared<lastStage)region.value=Math.floor(props.cleared/perRegion)
 battle.value=0
}
</script>
<template>
<Battle v-if="battle" :stage="battle" :team="team" :trial="trial" :preview="preview" :atlas="atlas"
 :ranger="ranger" :mage="mage" :fairy="fairy" :bomber="bomber" :artillery="artillery"
 :mastery="mastery" :save-mastery="saveMastery" :save="save?()=>save!(battle):undefined" @close="back"/>
<section v-else class="journey">
 <header>
  <button v-if="!trial&&!preview" aria-label="В окрестности" class="back" @click="$emit('close')">‹</button>
  <div><strong>{{territories[region][0]}}</strong><small>{{territories[region][1]}}</small></div>
  <span class="progress" aria-label="Пройдено этапов">{{cleared}} / {{lastStage}}</span>
 </header>
 <div class="land">
  <img class="terrain" :src="route.image" alt="" draggable="false"/>
  <button v-for="s of stages" :key="s.id" :disabled="s.locked" class="sigil"
   :class="{flag:true,done:s.done,boss:s.boss,current:s.id===cleared+1}"
   :aria-label="'Уровень '+s.id+(s.boss?' · Босс':'')+(s.done?' · Пройден':'')"
   :style="{left:s.x/4.5+'%',top:s.y/8+'%'}" @click="chosen=s.id">
   <TrailMark :boss="s.boss" :done="s.done" :current="s.id===cleared+1"/>
  </button>
 </div>
 <footer>
  <button aria-label="Предыдущий регион" :disabled="!region" @click="region--">‹</button>
  <div class="region-index">Регион {{region+1}} из {{territories.length}}<small>Этапы {{region*perRegion+1}}–{{(region+1)*perRegion}}</small></div>
  <button aria-label="Следующий регион" :disabled="region===territories.length-1" @click="region++">›</button>
 </footer>
 <div v-if="chosen" class="shade" @click.self="chosen=0">
  <div class="stage-dialog" role="dialog" aria-modal="true" aria-label="Этап кампании">
   <small>{{territories[region][0]}}</small>
   <h2>Уровень {{chosen}}{{chosen%perRegion===0?' · Босс':''}}</h2>
   <p>{{chosen<=cleared?'Повторный бой':territories[region][1]}}</p>
   <div class="stage-actions"><button @click="chosen=0">Назад</button>
   <button class="primary" @click="battle=chosen;chosen=0">В бой</button></div>
  </div>
 </div>
</section>
</template>
<style scoped>
.journey{position:fixed;inset:0;z-index:4900;background:radial-gradient(ellipse at top,#223832,#08151b 75%);color:#fae5b1;display:grid;grid-template-rows:auto minmax(0,1fr) auto;justify-items:center;font:16px Georgia,serif;text-align:center;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
.journey *{box-sizing:border-box}
.journey header,.journey footer{display:flex;align-items:center;justify-content:space-between;gap:10px;width:min(100%,520px);padding:8px 12px;background:linear-gradient(145deg,#233e48,#10262f);border-block:1px solid #b89863;box-shadow:0 3px 12px #050b1166}
.journey header>div{text-align:left;min-width:0;flex:1}
.journey header strong{display:block;font-size:clamp(16px,4.65vw,23px);line-height:1.15}
.journey small{display:block;color:#b5cac5;font:12px/1.3 system-ui;margin-top:4px}
.journey .progress{font:600 13px system-ui;color:#f7dca3;white-space:nowrap;border:1px solid #b5945f66;border-radius:8px;padding:8px;background:#0b2029}
.journey button{cursor:pointer;min-width:44px;min-height:44px;color:inherit;background:linear-gradient(#304b58,#142e39);border:1px solid #ad9065;border-radius:9px;font:24px Georgia;touch-action:manipulation}
.journey button:disabled{opacity:.42;cursor:default}
.land{position:relative;align-self:center;width:min(100vw,calc((100dvh - 128px - env(safe-area-inset-top) - env(safe-area-inset-bottom))*0.5625));aspect-ratio:9/16;background:#081815;box-shadow:0 0 18px #0006}
.terrain{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.land .sigil{position:absolute;translate:-50% -50%;width:12%;min-width:44px;min-height:44px;aspect-ratio:1;border:none;background:none;padding:0;color:#7cfff1;touch-action:manipulation}
.land .sigil.flag{height:9.5%;width:12.5%;min-height:0;aspect-ratio:auto;translate:-36% -85%}
.flag :deep(.banner){translate:-14% 35%}
.land .sigil:disabled{opacity:1}
.land .sigil:active:enabled{filter:brightness(1.25)}
.region-index{flex:1;font-size:17px}
.shade{position:absolute;inset:0;background:#06141cbb;display:grid;place-items:center;padding:16px}
.stage-dialog{width:min(100%,340px);padding:24px 22px 20px;background:linear-gradient(155deg,#25424b,#101f2f);border:1px solid #d2b078;border-radius:16px;box-shadow:0 14px 40px #050d17a0,inset 0 0 0 3px #bba36c1c}
.stage-dialog small{color:#b9d2ca;margin:0}
.stage-dialog h2{margin:8px 0;color:#ffe5b1;font:600 26px Georgia}
.stage-dialog p{font:14px/1.4 system-ui;color:#c9d9d4;margin:6px 0 24px}
.stage-actions{display:grid;grid-template-columns:1fr 1.4fr;gap:9px}
.stage-actions button{font:600 15px system-ui;padding:10px}
.stage-actions .primary{background:linear-gradient(#f5dfaa,#c7a060);color:#332715;border-color:#f9e9ba}
</style>
