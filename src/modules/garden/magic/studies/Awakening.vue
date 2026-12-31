<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {art,wingArt} from '../assets'
import {bank,banks,effects,elements,family,form,resources,title,tree,wings} from '../catalog'
import {plantName} from '../evolution'
import {wingNames} from '../rare'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {studies} from './catalog'
import {infusion,awaken} from './awakening'
const props=defineProps<{s:Grove,k:number,act:Action}>()
const s=props.s
const task=computed(()=>studies[props.k])
const targets=computed(()=>s.beds.flatMap((p,i)=>p&&family(p.id)===task.value.item?[{p,i}]:[]))
const i=ref(targets.value[0]?.i??-1)
const plant=computed(()=>s.beds[i.value])
const base=computed(()=>task.value.item*4)
const id=ref(0),path=ref(1)
watch(plant,p=>{
 id.value=p&&form(p.id)?p.id:base.value+1
 path.value=p?.path===1?2:1
},{immediate:true})
const branch=computed(()=>form(id.value)!)
const mix=computed(()=>infusion(s,props.k,i.value,id.value,path.value))
function apply(){
 const ability=effects[branch.value.paths[path.value-1]][0]
 props.act(()=>awaken(s,props.k,i.value,id.value,path.value),title(id.value)+' · '+ability,'Проверь запас ингредиентов')
}
</script>
<template>
 <section class="awakening">
  <h3>Настой пробуждения</h3>
  <small v-if="!targets.length">Посади растение семейства «{{title(base)}}» на любой поляне.</small>
  <template v-else-if="plant">
   <select v-model="i" aria-label="Растение для пробуждения">
    <option v-for="t in targets" :key="t.i" :value="t.i">{{plantName(t.p)}} · {{banks[bank(t.i)]}} №{{t.i+1}}</option>
   </select>
   <template v-if="!form(plant.id)">
    <small>Выбери постоянную форму</small>
    <div class="forms">
     <button v-for="(f,j) in tree[task.item]" :key="j" :aria-label="f.name" :aria-pressed="id===base+j+1" @click="id=base+j+1">
      <img :src="art('plant',base+j+1)" alt="">{{elements[f.element]}}
     </button>
    </div>
   </template>
   <div class="arrival-preview">
    <img :src="wingArt(branch.element)" alt="">
    <div><b>{{title(id)}}</b><small>Прилетит {{wings[branch.element]}}</small></div>
   </div>
   <small>{{effects[branch.passive][0]}} · {{effects[branch.passive][1]}}</small>
   <h4>{{plant.path?'Смена умения':'Выбери умение'}}</h4>
   <button v-for="(e,j) in branch.paths" :key="e" class="ability" :aria-label="effects[e][0]" :disabled="plant.path===j+1" :aria-pressed="path===j+1" @click="path=j+1">
    <b>{{effects[e][0]}}{{plant.path===j+1?' · активно':''}}</b><small>{{effects[e][1]}}</small>
   </button>
   <template v-if="mix">
    <div class="price">
     <img :src="wingArt(mix.wing)" alt="">
     <div>
      <small :class="{missing:!s.wings[mix.wing]}">{{wingNames[mix.wing]}} · {{s.wings[mix.wing]}}/1</small>
      <small :class="{missing:s.materials[mix.item]<2}">{{resources[mix.item]}} · {{s.materials[mix.item]}}/2</small>
      <small :class="{missing:!s.materials[mix.cost]}">{{resources[mix.cost]}} · {{s.materials[mix.cost]}}/1</small>
     </div>
    </div>
    <small v-if="!s.wings[mix.wing]">Открой ловушку на поляне со стихийной формой этого семейства и выбери «Редкая приманка».</small>
   <small v-if="plant.path">Форма и опыт сохранятся. Обратная смена потребует новый настой.</small>
    <button class="primary wide" :disabled="!mix.ready" @click="apply">{{plant.path?'Сменить умение':'Приготовить и полить'}}</button>
   </template>
   <small v-else>Это умение уже активно.</small>
  </template>
 </section>
</template>
<style scoped>
.awakening{margin-top:14px;background:linear-gradient(145deg,#293f34,#102c25);border:1px solid #b99c5f66;border-radius:16px;padding:12px}
h3,h4{margin:4px 0 10px;color:#ffe4a4}
h4{margin-top:12px}
select,.ability,.wide{width:100%;margin-bottom:7px}
select,.ability,.forms button{border:1px solid #83967966;border-radius:10px;background:#132f27;color:#f5e9c4;font-size:14px;padding:8px}
.forms{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:7px 0}
.forms img{display:block;width:100%;height:70px;object-fit:contain}
.ability{text-align:left}
button[aria-pressed=true]{border-color:#ffda8e;background:#4b5035}
.price,.arrival-preview{display:flex;align-items:center;gap:10px;margin:8px 0}
.price img,.arrival-preview img{width:22%;height:52px;object-fit:contain}
.missing{color:#ffa891}
.wide{margin-top:8px}
</style>
