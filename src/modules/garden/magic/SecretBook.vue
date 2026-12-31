<script setup lang="ts">
import SurgeBook from "./SurgeBook.vue"
import {computed,ref} from 'vue'
import {art} from './assets'
import {fee,secrets,hour} from './secrets'
import {bloom} from './evolution'
import {mutate,mutationCost,mutationPlan,prepareMutation} from './gifts'
import {element} from './traits'
import {resources,wings} from './catalog'
import {grades,pending,recipes} from './lab'
import type {Grove} from './state'
import type {Action} from './useGrove'
const p=defineProps<{s:Grove,i?:number,act?:Action}>()
const emit=defineEmits<{pick:[i:number],brew:[id:number],bloom:[]}>()
const host=computed(()=>p.i===undefined?null:p.s.beds[p.i])
const selected=ref(0)
const plan=computed(()=>p.i===undefined?null:mutationPlan(p.s,p.i,selected.value))
const entries=computed(()=>{
 const f=host.value
 return secrets.filter(x=>!f||(f.mutation?f.mutation===x.id:x.blooms.includes(f.bloom))).map(x=>{
  const progress=Math.min(x.count(p.s),x.target)
  const beds=f?[]:p.s.beds.flatMap((plant,i)=>plant&&x.blooms.includes(plant.bloom)&&!plant.mutation?[{plant,i}]:[])
  return {...x,progress,beds,open:progress===x.target,cost:mutationCost(p.s,x)}
 })
})
const seen=computed(()=>new Set([...p.s.beds,...p.s.stock].map(f=>f?.mutation).filter(Boolean)))
function confirm(id:number,name:string){
 const i=p.i
 if(i!==undefined&&p.act?.(()=>mutate(p.s,i,id),'Новая форма · '+name))emit('bloom')
}
</script>
<template>
 <section class="secrets">
  <h3>{{!host?'Тайные формы · '+seen.size+' из 4':host.mutation?'Пятая ступень':'Тайная развилка'}}</h3>
  <p v-if="!host" class="hint">Раскрой тайну и выбери одно растение с даром четвёртой ступени. Для каждой высшей формы есть два пути.</p>
  <p v-else-if="!host.mutation" class="hint">Выбери одну мутацию. Стихия, свойства и дар сохранятся.</p>
  <article v-for="x in entries" :key="x.id" :style="{'--accent':x.tint}" :class="{chosen:selected===x.id}">
   <button class="portrait" :class="{hiddenform:!x.open}" :disabled="!!host?.mutation" :aria-expanded="selected===x.id||!!host?.mutation"
    @click="selected=selected===x.id?0:x.id">
    <img :src="art('mutation',x.id)" alt="">
    <span>
     <b>{{x.open?x.name:'Тайна '+['','времени','луны','улья','бездны'][x.id]}}{{!host&&seen.has(x.id)?' ✓':''}}</b>
     <small v-if="x.open">{{x.effect}}</small>
     <template v-else>
      <small>{{x.goal}} · {{x.progress}}/{{x.target}}</small>
      <span class="meter"><span :style="{width:100*x.progress/x.target+'%',background:x.tint}"></span></span>
     </template>
     <small v-if="!host?.mutation" class="inspect">{{selected===x.id?'Свернуть ↑':host?'Условия и цена ↓':'Подходящие растения ↓'}}</small>
    </span>
   </button>
   <div v-if="host?.mutation===hour" class="info"><small>{{recipes[element(host)].name}} · {{recipes[host.bloom].name}}</small></div>
   <SurgeBook v-if="host?.mutation&&act&&i!==undefined" :key="i" :s="s" :i="i" :act="act"/>
   <div v-if="selected===x.id&&!host?.mutation" class="info">
    <small v-if="!x.open">{{x.effect}}</small>
    <small v-else>✓ {{x.goal}} · {{x.target}}/{{x.target}}</small>
    <small v-if="!host">Подойдёт одна из форм · {{x.blooms.map(n=>bloom(n)?.name).join(' · ')}}</small>
    <small v-else-if="x.id===hour">Рецепты · {{recipes[element(host)].name}} и {{recipes[host.bloom].name}}</small>
    <button class="line-item" v-for="v in x.cost.flasks" :key="v.id" @click="emit('brew',v.id)">
     <img :src="art('bottle',v.id)" alt="">
     <span><b>{{recipes[v.id].name}} ×1</b><small :class="{missing:v.slot<0&&!pending(s,v.id)}">{{v.slot>=0?'В запасе · '+grades[v.slot%5].name:pending(s,v.id)?'Уже в работе':'Нет флакона · К рецепту'}}</small></span>›
    </button>
    <div class="line-item"><img :src="art('plant',x.material*4)" alt=""><b :class="{missing:x.cost.have<fee}">{{resources[x.material]}} · {{x.cost.have}}/{{fee}}</b></div>
    <template v-if="host">
     <div class="need" v-if="plan&&act&&i!==undefined">
      <b>Для варки будут потрачены</b>
      <small>{{plan.ids.map(k=>wings[k]).join(' · ')}}</small>
      <small>{{plan.materials.flatMap((n,k)=>n?[resources[k]+' ×'+n]:[]).join(' · ')}}</small>
      <button class="secondary wide" @click="act(()=>prepareMutation(s,i!,x.id),'Недостающие настои в работе.')">Приготовить недостающие · {{plan.ids.length}}</button>
     </div>
     <small>Выбор навсегда. Сначала расходуются флаконы низшей доступной ступени.</small>
     <button v-if="x.open" class="primary wide" :disabled="!x.cost.ready" @click="confirm(x.id,x.name)">Превратить в «{{x.name}}»</button>
     <small v-else class="missing">{{x.goal}} · {{x.progress}}/{{x.target}}</small>
    </template>
    <template v-else>
     <button v-for="a in x.beds" :key="a.i" class="secondary wide" @click="emit('pick',a.i)">{{bloom(a.plant.bloom)?.name}} · место {{a.i+1}} {{a.plant.gift?'›':'· Выбрать дар'}}</button>
     <small v-if="!x.beds.length">На поляне нет подходящего растения со свободной ветвью. Загляни в питомник или открой «Развитие».</small>
    </template>
   </div>
  </article>
 </section>
</template>
<style scoped>
.secrets article{margin:9px 0;border-radius:16px;background:radial-gradient(ellipse 48% 145px at 12% 60px,color-mix(in srgb,var(--accent) 22%,transparent),transparent),#102924;border:1px solid #a9bc8c51;overflow:hidden}
.secrets .chosen{border-color:var(--accent)}
.secrets .portrait{display:flex;width:100%;align-items:center;gap:12px;background:none;text-align:left;padding:10px 12px 10px 6px}
.secrets .portrait:disabled{opacity:1!important;cursor:default}
.portrait img{width:31%;max-width:118px;object-fit:contain;aspect-ratio:1}
.hiddenform img{filter:brightness(.16) saturate(.65) drop-shadow(0 0 5px var(--accent))}
.portrait>span{flex:1}
.portrait b{font:clamp(18px,2vw,22px)/1.12 Georgia,serif;color:var(--accent)}
.portrait .inspect{color:var(--accent);margin-top:7px}
.portrait .meter{display:block;background:#416052}
.info{padding:0 12px 12px}
.info .line-item{padding:6px 0}
.info img{width:38px;height:38px}
</style>
