<script setup lang="ts">
import PlantPortrait from './PlantPortrait.vue'
import {computed,ref} from 'vue'
import {art} from './assets'
import {elements,colors,title,wings,resources,sourceNames,family,families,seconds} from './catalog'
import {amberYield,gather,yieldAt} from './grove'
import {evolution,options,develop,waterBonus,plantName,price} from './evolution'
import {grades,recipes,pending} from './lab'
import {element} from './traits'
import type {Grove} from './state'
import type {Action} from './useGrove'
const p=defineProps<{s:Grove,i?:number,act?:Action,preferred?:number}>()
const emit=defineEmits<{brew:[id:number],pick:[i:number,id:number],focus:[id:number],bloom:[]}>()
const host=computed(()=>p.i===undefined?null:p.s.beds[p.i])
const list=computed(()=>host.value?options(host.value):evolution)
const choice=ref(p.preferred??0)
const current=computed(()=>list.value.find(x=>x.id===(host.value?.bloom||choice.value))??list.value[0])
const id=computed(()=>current.value.id)
const cost=computed(()=>price(p.s,id.value))
const shortages=computed(()=>cost.value.items.filter(x=>x.have<x.amount).map(x=>{
 const plants=p.s.beds.flatMap((f,i)=>f&&(family(f.id)===x.k||x.k===3&&amberYield(f))?[{f,i}]:[])
 const best=plants.sort((a,b)=>yieldAt(p.s,b.i)-yieldAt(p.s,a.i)||a.f.next-b.f.next)[0]
 return {...x,best}
}))
const seen=computed(()=>new Set([...p.s.beds,...p.s.stock].map(f=>f?.bloom).filter(Boolean)))
const hosts=computed(()=>p.s.beds.flatMap((f,i)=>{
 if(!f||f.bloom||!current.value.elements.includes(element(f)))return []
 return [{i,f}]
}).sort((a,b)=>Number(!!b.f.path)-Number(!!a.f.path)))
function create(){
 const n=id.value,i=p.i
 if(i!==undefined&&p.act?.(()=>develop(p.s,i,n),'Открыта форма · '+current.value.name))emit('bloom')
}
</script>
<template>
 <section v-if="list.length" class="evolution">
  <h3>{{host?(host.bloom&&!host.mutation?'Высшая форма':'Третья ступень'):'Высшие формы · '+seen.size+' из '+evolution.length}}</h3>
  <div v-if="!host?.bloom" class="potions">
   <button v-for="x in list" :key="x.id" :aria-label="x.name" :aria-pressed="x.id===id" @click="choice=x.id;emit('focus',x.id)">
    <img :src="art('bloom',x.id)" alt=""><small v-if="seen.has(x.id)">✓</small>
   </button>
  </div>
  <div class="bloom-card" :style="{'--tone':colors[id]}">
   <img :src="art('bloom',id)" alt="">
   <div><b>{{current.name}}</b>
    <small v-if="host">{{title(host.id)}} · {{elements[element(host)]}}</small>
    <small v-else>Подходит одна из стихий<br>{{current.elements.map(e=>elements[e]).join(' · ')}}</small>
    <small class="companion"><img :src="art('wing',id)" alt="">{{wings[id]}} · +1 за полёт</small>
   </div>
  </div>
  <template v-if="host?.bloom">
   <p class="hint">Растение сохранило оба свойства и приманивает ещё один вид бабочек.</p>
   <button class="line-item" @click="emit('brew',id)"><img :src="art('bottle',id)" alt=""><span><b>{{recipes[id].name}}</b><small>Полив · +{{waterBonus(host,id)}} за сбор</small></span>›</button>
  </template>
  <template v-else>
   <p class="hint">Растение привлечёт ещё один вид бабочек. Полив настоем «{{recipes[id].name}}» даст +6 за сбор.</p>
   <button class="line-item" @click="emit('brew',id)"><img :src="art('bottle',id)" alt=""><span>
    <b>{{recipes[id].name}} ×1</b>
    <small :class="{missing:cost.slot<0&&!pending(s,id)}">{{cost.slot<0?(pending(s,id)?'Уже в работе':'Нет флакона · К рецепту'):'В запасе · '+grades[cost.slot%5].name}}</small></span>›</button>
   <div class="fees">
    <div v-for="v in cost.items" :key="v.k"><img :src="art('plant',v.k*4)" alt="">
     <span>{{resources[v.k]}}<b :class="{missing:v.have<v.amount}">{{v.have}} / {{v.amount}}</b></span>
    </div>
   </div>
   <div class="need" v-for="v in shortages" :key="v.k">
    {{resources[v.k]}} · не хватает {{v.amount-v.have}}
    <template v-if="v.best">
     <small>{{plantName(v.best.f)}} · место {{v.best.i+1}}{{v.best.f.stored?'':' · через '+seconds(v.best.f.next-s.clock)}}</small>
     <button v-if="v.best.f.stored&&act" class="secondary wide" @click="act(()=>gather(s,v.best.i),'Урожай собран.')">Собрать · {{amberYield(v.best.f)?'Урожай':resources[v.k]}} +{{yieldAt(s,v.best.i)}}</button>
    </template>
    <small v-else>Посади растение из семейства «{{families[v.k]}}».</small>
   </div>
   <template v-if="host">
    <p class="gloss">Выбор навсегда. Стихия, свойства и урожай сохранятся. Сначала расходуется флакон низшей доступной ступени.</p>
    <button class="primary wide" :disabled="!cost.ready" @click="create">Развить · {{current.name}}</button>
   </template>
   <template v-else>
    <p class="gloss">Выбери одно растение. Для развития ему нужно дополнительное свойство второй ступени.</p>
    <button class="line-item" v-for="a in hosts" :key="a.i" @click="emit('pick',a.i,id)">
     <PlantPortrait :plant="a.f"/><span><b>{{plantName(a.f)}} · {{a.i+1}}</b><small>{{a.f.path?(cost.ready?'Можно развить':'К условиям развития'):'Выбери второе свойство'}}</small></span>›</button>
    <details><summary>Какие растения подходят</summary>
     <p v-for="e in current.elements" :key="e" class="gloss"><strong :style="{color:colors[e]}">{{elements[e]}}</strong> · {{sourceNames(e)}}</p>
    </details>
   </template>
  </template>
 </section>
</template>
<style scoped>
.fees{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0}.fees>div{display:flex;align-items:center;gap:6px;background:#112c25aa;border-radius:10px;padding:7px;font-size:12px;color:#d8e4c9}.fees img{width:29%;height:36px;object-fit:contain}.fees b{margin-top:4px}
.evolution .potions{display:flex;margin:7px 0 10px}
.evolution .potions button{flex:1;max-width:82px}
.evolution .bloom-card{display:flex;align-items:center;gap:12px;border-radius:16px;padding:12px;background:radial-gradient(ellipse at 10% 40%,color-mix(in srgb,var(--tone) 23%,transparent),transparent 64%),#102c28;border:1px solid #afa36a73}
.bloom-card>img{width:35%;max-height:124px;object-fit:contain}
.bloom-card b{font:clamp(18px,2vw,23px)/1.1 Georgia,serif;color:#ffebbd}
.bloom-card .companion{display:flex;align-items:center;gap:6px;color:var(--tone)}
.companion img{width:30px;height:30px;object-fit:contain}
.evolution .gloss,.evolution .hint{margin:10px 0}
</style>
