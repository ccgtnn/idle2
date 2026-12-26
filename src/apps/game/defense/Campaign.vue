<script setup lang="ts">
import {computed,ref} from 'vue'
import {lastStage,perRegion,territories} from '../../../core/territories'
import type {Hero} from '../../../modules/defense'
import {routes} from './routes'
import TrailMark from './TrailMark.vue'
import Battle from './Battle.vue'
import mage from './defense-mage.webp'
import artillery from './defense-artillery.webp'
import bomber from './defense-bomber.webp'
import fairy from './defense-fairy.webp'
import ranger from './defense-ranger.webp'


const props=defineProps<{team:Hero[],cleared:number,variant?:number,atlas?:string,trial?:boolean,save?:(stage:number)=>Promise<void>}>()
defineEmits<{close:[]}>()
const region=ref(Math.floor(Math.min(lastStage-1,props.cleared)/perRegion))
const chosen=ref(0),battle=ref(0)
const route=computed(()=>routes[region.value])
const stages=computed(()=>route.value.points.map(([x,y],i)=>{
 const id=region.value*perRegion+i+1
 return {id,x,y,boss:id%perRegion===0,done:id<=props.cleared,locked:!props.trial&&id>props.cleared+1}
}))
function back(){
 if(battle.value===props.cleared&&props.cleared<lastStage)region.value=Math.floor(props.cleared/perRegion)
 battle.value=0
}
</script>
<template>
<Battle v-if="battle" :stage="battle" :team="team" :trial="trial" :atlas="atlas"
 :ranger="ranger" :mage="mage" :fairy="fairy" :bomber="bomber" :artillery="artillery"
 :save="save?()=>save!(battle):undefined" @close="back"/>
<section v-else class="journey">
 <header>
  <button v-if="!trial" aria-label="В окрестности" @click="$emit('close')">←</button>
  <div><strong>{{territories[region][0]}}</strong><small>{{territories[region][1]}}</small></div>
  <slot v-if="trial"/><span v-else>{{cleared}} / {{lastStage}}</span>
 </header>
 <div class="land">
  <img class="terrain" :src="route.image" alt="" draggable="false"/>
  <button v-for="s of stages" :key="s.id" :disabled="s.locked" class="sigil"
   :class="{flag:!variant,done:s.done,boss:s.boss,current:s.id===cleared+1}"
   :aria-label="'Уровень '+s.id+(s.boss?' · Босс':'')+(s.done?' · Пройден':'')"
   :style="{left:s.x/4.5+'%',top:s.y/8+'%'}" @click="chosen=s.id">
   <TrailMark :variant="variant" :boss="s.boss" :done="s.done" :current="s.id===cleared+1"/>
  </button>
 </div>
 <footer>
  <button aria-label="Предыдущий регион" :disabled="!region" @click="region--">‹</button>
  <div>Регион {{region+1}} из {{territories.length}}<small>{{region*perRegion+1}} – {{(region+1)*perRegion}} · {{trial?'Без сохранения':cleared===lastStage?'Все земли свободны':'Пройдено '+cleared+' из '+lastStage}}</small></div>
  <button aria-label="Следующий регион" :disabled="region===territories.length-1" @click="region++">›</button>
 </footer>
 <div v-if="chosen" class="shade" @click.self="chosen=0">
  <div role="dialog" aria-modal="true">
   <strong>Уровень {{chosen}}{{chosen%perRegion===0?' · Босс':''}}</strong>
   <p>{{territories[region][0]}} · {{chosen<=cleared?'Повторный бой':'Лесная поляна'}}</p>
   <button @click="chosen=0">Назад</button>
   <button @click="battle=chosen;chosen=0">В бой</button>
  </div>
 </div>
</section>
</template>
<style scoped>
.journey{position:fixed;inset:0;z-index:4900;background:#081815;color:#f9dfa1;display:grid;grid-template-rows:auto minmax(0,1fr) auto;justify-items:center;font:16px Georgia,serif;text-align:center;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
.journey header,.journey footer{display:flex;align-items:center;justify-content:space-between;box-sizing:border-box;width:min(100%,520px);padding:6px 10px;background:linear-gradient(#15342e,#0b211f);border-block:1px solid #aa8956}
.journey header :deep(button){font:600 13px system-ui!important;padding:4px 7px}
.journey small{display:block;color:#bee0cc;font:12px system-ui;margin-top:3px}
.journey span{font:12px system-ui}
.journey header :deep(button),.journey button{cursor:pointer;min-width:42px;min-height:42px;color:inherit;background:#203c34;border:1px solid #b79760;border-radius:12px;font:22px Georgia}
.journey button:disabled{opacity:.58;cursor:default}
.land{position:relative;align-self:center;width:min(100vw,calc((100dvh - 114px - env(safe-area-inset-top) - env(safe-area-inset-bottom))*0.5625));aspect-ratio:9/16;background:#081815}
.terrain{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.land .sigil{position:absolute;translate:-50% -50%;width:12%;min-width:44px;min-height:44px;aspect-ratio:1;border:none;background:none;padding:0;color:#7cfff1;touch-action:manipulation}
.land .sigil.flag{height:9.5%;width:12.5%;min-height:0;aspect-ratio:auto;translate:-36% -85%}
.flag :deep(.banner){translate:-14% 35%}
.land .sigil:disabled{opacity:1}
.land .sigil:active:enabled{filter:brightness(1.25)}
.shade{position:absolute;inset:0;background:#020e16ba;display:grid;place-items:center}
.shade div{padding:22px;background:#102723;border:2px solid #cca369;border-radius:16px}
.shade button{font-size:17px;padding:8px 16px;margin:4px}
.shade button:last-child{background:#34613d}
</style>
