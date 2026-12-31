<script setup lang="ts">
import Awakening from "./Awakening.vue"
import {computed,ref} from 'vue'
import {art,wingArt} from '../assets'
import {resources} from '../catalog'
import {wingNames} from '../rare'
import {research} from '../formula'
import {inventory,pairs,dose,label} from '../experiments/catalog'
import {runs} from '../experiments/rules'
import DoseEffect from '../experiments/DoseEffect.vue'
import {opponents,moves} from '../trial/battle'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {studies} from './catalog'
import {eligible,matches} from './rules'
import StudyBattle from './StudyBattle.vue'
const props=defineProps<{s:Grove,act:Action,k:number,preferred:number}>()
const emit=defineEmits<{select:[id:number],mix:[id:number]}>()
const s=props.s
const task=computed(()=>studies[props.k])
const report=computed(()=>s.experiments.reports[props.k])
const stock=computed(()=>inventory(s))
const options=computed(()=>stock.value.filter(v=>matches(props.k,v.k)))
const selection=ref(props.preferred)
const slot=computed(()=>options.value.find(v=>v.k===selection.value)?.k??options.value[0]?.k??-1)
const recipeIds=computed(()=>pairs.flatMap((p,id)=>eligible(props.k,id)?[{id,p,n:runs(s,id)}]:[]))
const battle=ref(false)
const locked=computed(()=>props.k===5&&research(s).level<3)
function pick(k:number){selection.value=-1;emit('select',k)}
</script>
<template>
 <section class="studies">
  <StudyBattle v-if="battle&&!report" :s="s" :act="act" :k="k" :slot="slot" @back="battle=false"/>
  <template v-else>
   <div class="list">
    <button v-for="(v,j) in studies" :key="j" :aria-label="v.name" :aria-pressed="j===k" @click="pick(j)">
     <img :src="art('plant',v.item*4)" alt="">
     <span v-if="s.experiments.reports[j]">✓</span><span v-else-if="stock.some(x=>matches(j,x.k))">✦</span>
    </button>
   </div>
   <div class="brief">
    <img :src="art('boss',task.foe)" alt="">
    <div><b>{{task.name}}</b><small>{{opponents[task.foe].name}} · Учебный отряд</small>{{task.goal}}.</div>
   </div>
   <div class="prize">
    <img :src="wingArt(task.wing)" alt="">
    <div><b>{{report?'Получено':'Награда'}} · {{wingNames[task.wing]}}</b><small>{{resources[task.item]}} ×4</small></div>
   </div>
   <template v-if="report">
    <h3>Исследование завершено</h3>
    <p class="hint">{{label(dose(report.slot)!)}}</p>
    <small>Ходы · {{report.actions.map(a=>moves[a].name).join(' → ')}}</small>
    <button class="secondary wide" v-if="s.experiments.reports.includes(null)" @click="pick(s.experiments.reports.indexOf(null))">К следующему заданию</button>
    <Awakening :key="k" :s="s" :k="k" :act="act"/>
   </template>
   <template v-else>
    <p class="hint">Ингредиент · {{resources[task.item]}}. {{['Любая степень стабильности.','Смягчённая или устойчивая смесь.','Только устойчивая смесь.'][task.q]}}
     {{k===4?'Без кристалла.':k===5?'Ранг флакона от мастера. Энергия — основное свойство.':''}}</p>
    <template v-if="slot>=0">
     <select aria-label="Смесь для задания" :value="slot" @change="selection=Number(($event.target as HTMLSelectElement).value)">
      <option v-for="v in options" :key="v.k" :value="v.k">{{v.label}} ×{{v.n}}</option>
     </select>
     <small><DoseEffect :sample="dose(slot)!"/></small>
     <button class="primary wide" @click="battle=true">Начать испытание</button>
    </template>
    <p v-else-if="locked" class="hint">Сначала достигни ранга мастера. Нужно 180 обычных варок и 9 разных рецептов.</p>
    <b v-else>В запасе нет подходящей смеси</b>
    <small>Попытки бесплатны. Один флакон спишется при получении награды. Награду можно забрать один раз.</small>
    <details :open="slot<0&&!locked">
     <summary>Подходящие рецепты</summary>
     <small v-if="task.q">Второй опыт даёт смягчённую смесь. С третьего опыта выбери указанную в записях бабочку для устойчивой смеси.</small>
     <button v-for="{id,p,n} in recipeIds" :key="id" class="line-item" :aria-label="resources[p.a]+' + '+resources[p.b]" @click="emit('mix',id)">
      <img :src="art('plant',p.b*4)" alt=""><span><b>{{resources[p.a]}} + {{resources[p.b]}}</b>
      <small>{{n?p.name:'Не изучено'}} · Опытов {{n}}</small></span>›
     </button>
    </details>
   </template>
  </template>
 </section>
</template>
<style scoped>
.list{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
.list button{position:relative;border:1px solid #72896c55;border-radius:10px;background:#122e26;padding:3px}
.list [aria-pressed=true]{background:radial-gradient(#827842,#3b4b32);border-color:#f4cd75}
.list img{width:100%;height:clamp(38px,10vw,54px);object-fit:contain}
.list span{position:absolute;top:0;right:0;color:#ffdc86;background:#153328;border-radius:8px;font-size:13px}
.brief,.prize{display:flex;align-items:center;gap:10px;margin:10px 0;font-size:14px}
.brief{background:linear-gradient(115deg,#493a2f,#182c25);border:1px solid #b4926659;border-radius:14px;padding:10px}
.brief img{width:28%;max-height:95px;object-fit:contain}
.brief b{font:20px Georgia,serif}
.brief small{margin-bottom:6px}
.prize img{width:19%;height:53px;object-fit:contain}
summary{cursor:pointer;color:#f7daa2;padding:12px 0;font-size:14px}
select{width:100%;min-height:40px;font-size:13px;padding:5px;background:#132e26;color:#ffdfa1;border:1px solid #8ea273;border-radius:10px}
.wide{margin:9px 0}
</style>
