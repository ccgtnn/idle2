<script setup lang="ts">
import {computed,ref} from 'vue'
import {lastStage,perRegion,territories} from '../../../core/territories'
import type {Hero} from '../../../modules/defense'
import Battle from './Battle.vue'
import mage from './defense-mage.webp'
import artillery from './defense-artillery.webp'
import bomber from './defense-bomber.webp'
import fairy from './defense-fairy.webp'
import ranger from './defense-ranger.webp'


const props=defineProps<{team:Hero[],cleared:number,atlas?:string,trial?:boolean,save?:(stage:number)=>Promise<void>}>()
defineEmits<{close:[]}>()
const region=ref(Math.floor(Math.min(lastStage-1,props.cleared)/perRegion))
const chosen=ref(0),battle=ref(0)
const points=[[50,94],[30,85],[55,80],[72,74],[39,67],[48,59],[66,53],[36,45],[54,38],[63,30],[40,23],[50,10]]
const stages=computed(()=>points.map(([x,y],i)=>{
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
  <span>{{trial?'Проба':cleared+' / '+lastStage}}</span>
 </header>
 <div class="land">
  <button v-for="s of stages" :key="s.id" :disabled="s.locked" class="sigil"
   :class="{done:s.done,boss:s.boss,current:s.id===cleared+1}"
   :aria-label="'Уровень '+s.id+(s.boss?' · Босс':'')+(s.done?' · Пройден':'')"
   :style="{left:s.x+'%',top:s.y+'%'}" @click="chosen=s.id"/>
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
.journey small{display:block;color:#bee0cc;font:12px system-ui;margin-top:3px}
.journey span{font:12px system-ui}
.journey button{cursor:pointer;min-width:42px;min-height:42px;color:inherit;background:#203c34;border:1px solid #b79760;border-radius:12px;font:22px Georgia}
.journey button:disabled{opacity:.58;cursor:default}
.land{position:relative;align-self:center;width:min(100vw,calc((100dvh - 114px - env(safe-area-inset-top) - env(safe-area-inset-bottom))*0.5625));aspect-ratio:9/16;background:url('./map.webp') center/cover}
.land .sigil{position:absolute;translate:-50% -50%;width:18%;min-width:40px;min-height:40px;aspect-ratio:1;border:none;background:transparent none 100% 0/200% 200% no-repeat;border-radius:0;padding:0}
.land .sigil::before{content:"";position:absolute;inset:0;background:inherit;background-image:url('./nodes.webp')}
.land .boss{background-position:100% 100%;width:22%}
.land .sigil:disabled:not(.boss){background-position:0 0}
.land .sigil:disabled{filter:grayscale(.8);opacity:.88}
.land .done{background-position:0 100%}
@media(prefers-reduced-motion:no-preference){.current::before{animation:float 2.5s ease-in-out infinite}.boss:not(:disabled,.done)::before{animation:pulse 2s ease-in-out infinite}}
@keyframes float{50%{translate:0 -4px}}
@keyframes pulse{50%{scale:1.07}}
.shade{position:absolute;inset:0;background:#020e16ba;display:grid;place-items:center}
.shade div{padding:22px;background:#102723;border:2px solid #cca369;border-radius:16px}
.shade button{font-size:17px;padding:8px 16px;margin:4px}
.shade button:last-child{background:#34613d}
</style>
