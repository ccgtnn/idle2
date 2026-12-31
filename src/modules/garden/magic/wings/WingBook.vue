<script setup lang="ts">
import PlantPortrait from '../PlantPortrait.vue'
import {ref,computed,watch} from 'vue'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {art,wingArt} from '../assets'
import {form,resources,bank} from '../catalog'
import {plantName} from '../evolution'
import {recipes,grades} from '../formula'
import {wingNames} from '../rare'
import {branches} from '../journey/route'
import {artFor,arts} from './catalog'
import {learn,equip,tuition} from './train'
const p=defineProps<{s:Grove,act:Action,i:number}>()
const emit=defineEmits<{back:[],journey:[],brew:[id:number],trap:[side:number],pick:[i:number]}>()
const list=computed(()=>p.s.beds.flatMap((f,i)=>f&&form(f.id)?[{i,f}]:[]))
const index=ref(list.value.find(v=>v.i===p.i)?.i??list.value[0]?.i??-1)
const plant=computed(()=>p.s.beds[index.value])
const active=computed(()=>artFor(plant.value?.skill))
const first=()=>Math.max(0,p.s.journey.best.findIndex(Boolean))
const trail=ref(active.value?.trail??first())
watch(index,()=>{trail.value=active.value?.trail??first()})
const options=computed(()=>arts.filter(a=>a.trail===trail.value).map(a=>({a,c:tuition(p.s,index.value,a.id)!})))
function study(id:number){
 p.act(()=>learn(p.s,index.value,id),'Изучено и выбрано · '+artFor(id)!.name)
}
function switchTo(id:number){
 p.act(()=>equip(p.s,index.value,id),id?'Выбрано · '+artFor(id)!.name:'Умение отключено.')
}
</script>
<template>
 <section class="wing-book">
  <div class="book-title"><button aria-label="Назад" @click="emit('back')">‹</button><h2>Крылья троп</h2><span></span></div>
  <template v-if="plant">
   <div class="owner">
    <PlantPortrait :plant="plant"/>
    <div>
     <select v-model="index" aria-label="Кого обучить">
      <option v-for="v in list" :key="v.i" :value="v.i">№{{v.i+1}} · {{plantName(v.f)}}</option>
     </select>
     <small v-if="plantName(plant).length>15" class="plant-label">{{plantName(plant)}}</small>
     <small>{{active?'Выбрано · '+active.name:'Выбери умение для растения'}}</small>
    </div>
    <img v-if="active" :src="wingArt(active.wing)" alt="">
   </div>
   <p class="hint">У каждого растения одно активное умение. В бою можно усилить один приём на весь отряд. На поляне умение привлекает бабочку.</p>
   <div class="paths">
    <button v-for="(b,k) in branches" :key="k" :aria-label="b.name" :aria-pressed="trail===k" @click="trail=k">
     <img :src="art('boss',b.foe)" alt=""><span>{{b.name}}</span>
     <small>{{s.journey.rare[k]?'★★':s.journey.best[k]?'★☆':'☆☆'}}</small>
    </button>
   </div>
   <article v-for="{a,c} in options" :key="a.id" :class="{active:plant.skill===a.id}">
    <div class="ability">
     <img :src="wingArt(a.wing)" alt="">
     <div><b>{{a.name}} {{plant.skill===a.id?'✓':''}}</b><small>{{wingNames[a.wing]}}</small></div>
     <em>{{a.id%2?'I':'II'}}</em>
    </div>
    <p>{{a.description}}</p>
    <template v-if="c.learned">
     <button class="secondary wide" @click="switchTo(plant.skill===a.id?0:a.id)">{{plant.skill===a.id?'Отключить':'Выбрать'}} · {{a.name}}</button>
    </template>
    <small v-else-if="c.lock" class="lock">{{c.lock}}</small>
    <template v-else>
     <div class="cost">
      <img :src="art('bottle',a.recipe)" alt="">
      <div><small :class="{missing:c.slot<0}">{{recipes[a.recipe].name}} ×1 {{c.slot<0?'':'· '+grades[c.slot%5].name}}</small>
      <small :class="{missing:c.have<c.amount}">{{resources[c.material]}} · {{c.have}}/{{c.amount}}</small></div>
     </div>
     <button v-if="c.slot<0" class="secondary wide" @click="emit('brew',a.recipe)">К рецепту · {{recipes[a.recipe].name}}</button>
     <button v-else class="primary wide" :disabled="!c.ready" @click="study(a.id)">Изучить · {{a.name}}</button>
    </template>
   </article>
   <p class="hint">Изучение расходует указанные материалы и один флакон низшей доступной ступени. Переключение бесплатно. В начатом походе сохраняется прежнее умение.</p>
   <button v-if="active" class="secondary wide" @click="emit('trap',bank(index))">К ловушке · {{wingNames[active.wing]}}</button>
   <button class="text-btn" @click="emit('pick',index)">К растению · {{plantName(plant)}}</button>
  </template>
  <template v-else>
   <p class="hint">Сначала выбери стихию для ростка на поляне. Затем вернись, чтобы изучить умения пройденных троп.</p>
   <button class="secondary wide" @click="emit('pick',i)">К растениям</button>
  </template>
  <button class="secondary wide" @click="emit('journey')">К походу · Три тропы</button>
 </section>
</template>
<style scoped>
.owner,.ability,.cost{display:flex;gap:9px;align-items:center}
.owner{margin:10px 0;border-radius:15px;padding:8px;background:linear-gradient(110deg,#496044,#14332e 74%);border:1px solid #a7b77c6e}
.owner div,.ability div{flex:1;min-width:0}
.owner img,.ability img{width:19%;height:63px;object-fit:contain}
.owner img+div+img{width:15%}
.owner select{width:100%;background:#153328;color:#ffe8aa;border:1px solid #99b38a66;border-radius:9px;min-height:37px;font-size:13px;padding:4px}
.paths{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.paths button{display:flex;align-items:center;flex-direction:column;border:1px solid #a7b77c44;border-radius:13px;background:#132f28;color:#e1e3ce;padding:6px 2px;font-size:clamp(12px,3vw,13px)}
.paths img{width:80%;height:58px;object-fit:contain;margin-bottom:4px}
.paths span{margin-bottom:auto}
.paths small{color:#ffce7a;letter-spacing:3px}
.paths [aria-pressed=true]{background:radial-gradient(ellipse at top,#656434,#253d30);border-color:#edc17e}
article{background:linear-gradient(115deg,#304435,#142f2d);border:1px solid #a7b77c55;margin:8px 0;border-radius:16px;padding:10px 12px}
article.active{background:linear-gradient(110deg,#215148,#16362f);border-color:#9ad5b6}
.ability img{height:50px}
.ability em{font:22px Georgia;color:#ffdc8a}
.ability b{font:19px Georgia;color:#ffe7ac}
article p{font-size:13px;line-height:1.4;margin:6px 0;color:#e3edd6}
.cost{border-top:1px solid #abae773f;padding-top:5px}
.cost img{width:38px;height:42px;object-fit:contain}
.lock{color:#e1c798}
.plant-label{display:none}
@media(max-width:410px){
 .owner{gap:6px;padding:6px}
 .owner img+div+img{display:none}
 .owner select{font-size:12px}
 .plant-label{display:block;color:#fde2a3}
}
</style>
