<script setup lang="ts">
import CrownPreview from "./CrownPreview.vue"
import PlantPortrait from '../PlantPortrait.vue'
import {computed,ref,watch,onMounted} from 'vue'
import {art,wingArt} from '../assets'
import {open,form,bank,resources,family,families,seconds} from '../catalog'
import {plantName,waterBonus} from '../evolution'
import {recipes,grades,research} from '../formula'
import {amberYield,gather,yieldAt} from '../grove'
import {count,mastered} from '../net/flight'
import {wingNames} from '../rare'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {hive} from '../secrets'
import {element} from '../traits'
import {activate,goals,paths,pathOf,points,tier,maxXP} from './effects'
import {infuse,preview,strength,affinity} from './rules'
const props=defineProps<{s:Grove,i:number,recipe:number,direction:number,act:Action}>()
const emit=defineEmits<{select:[i:number],back:[],plant:[i:number],brew:[id:number],trap:[side:number],net:[side:number]}>()
const s=props.s
const list=computed(()=>s.beds.flatMap((p,i)=>p&&form(p.id)?[{i,p}]:[]))
const index=ref(list.value.find(v=>v.i===props.i)?.i??list.value[0]?.i??-1)
const plant=computed(()=>s.beds[index.value])
const firstBed=computed(()=>s.beds.findIndex(p=>p!==null))
const stocked=(id:number)=>s.bottles.findIndex((n,k)=>n&&Math.floor(k/5)===id)
const path=ref(1),slot=ref(0),wing=ref(0)
const recipeId=computed(()=>Math.floor(slot.value/5))
const mix=computed(()=>plant.value&&preview(s,plant.value,slot.value,wing.value))
const level=computed(()=>plant.value?tier(points(plant.value,path.value)):0)
const active=computed(()=>plant.value?.care?.active??0)
const choices=computed(()=>recipes.flatMap((r,id)=>{
 if(pathOf(id)!==path.value)return []
 const bottles=grades.flatMap((g,k)=>{
  const n=s.bottles[id*5+k]
  return n?[{slot:id*5+k,label:r.name+' · '+(3+k)+' порц. ×'+n}]:[]
 })
 return bottles.length?bottles:[{slot:id*5+research(s).level,label:r.name+' · нет'}]
}))
const wings=computed(()=>s.wings.flatMap((n,k)=>n&&k<count?[k]:[])
 .sort((a,b)=>strength(s,b,recipeId.value)-strength(s,a,recipeId.value)||a-b))
function recommend(){wing.value=wings.value[0]??recipeId.value}
function focus(k:number,prefer=-1){
 path.value=k
 const available=choices.value.find(c=>s.bottles[c.slot])
 slot.value=choices.value.find(c=>Math.floor(c.slot/5)===prefer)?.slot??available?.slot??choices.value[0].slot
 recommend()
}
function reset(){
 const p=plant.value
 if(!p)return
 emit('select',index.value)
 if(props.direction)return focus(props.direction)
 const id=p.care?.rate?p.tonic:props.recipe>=0?props.recipe:recipes.findIndex((_,id)=>stocked(id)>=0&&points(p,pathOf(id))<maxXP)
 focus(id>=0?pathOf(id):active.value||1,id)
}
onMounted(reset)
watch(index,reset)
watch(choices,options=>{
 if(!options.some(c=>c.slot===slot.value))focus(path.value,recipeId.value)
})
watch(wings,ids=>{if(!ids.includes(wing.value))recommend()})
const source=computed(()=>{
 const item=mix.value?.item
 const ready=s.beds.findIndex(p=>p&&p.stored&&(family(p.id)===item||item===3&&amberYield(p)))
 if(ready>=0)return ready
 return s.beds.findIndex(p=>p&&(family(p.id)===item||item===3&&p.mutation===hive))
})
const vacant=computed(()=>{
 const i=s.beds.findIndex((p,i)=>!p&&open(s.size,i))
 return i<0?index.value:i
})
function harvestSource(){
 const i=source.value
 if(i>=0)props.act(()=>gather(s,i),'Ингредиенты собраны.','В запасе не хватает места.')
}
const icons=computed(()=>[art('plant',plant.value?family(plant.value.id)*4:0),wingArt(plant.value?element(plant.value):0),art('bottle',4)])
const effect=computed(()=>{
 const n=level.value||1
 if(path.value===1)return '+'+n+' к урожаю за каждую порцию.'
 if(path.value===2)return '+'+n+' к улову вида «'+wingNames[element(plant.value!)]+'». На поляне действует сильнейшая приманка этого вида.'
 return '+'+3*n+' энергии за ход растения. В походе действует со старта следующего маршрута.'
})
function collect(){
 const p=plant.value!
 const id=p.care?.rate?pathOf(p.tonic):0
 const before=points(p,id)
 if(props.act(()=>gather(s,index.value),'Урожай собран.','В запасе не хватает места.')&&id&&points(p,id)>before)focus(id)
}
function water(){
 const message='Смесь внесена. Собери урожай для развития.'
 if(props.act(()=>infuse(s,index.value,slot.value,wing.value),message))focus(path.value,recipeId.value)
}
</script>
<template>
 <section class="care">
  <div class="book-title"><button aria-label="Назад" @click="emit('back')">‹</button><h2>Живой полив</h2><span></span></div>
  <template v-if="plant&&mix">
   <div class="sprout">
    <PlantPortrait :plant="plant"/>
    <div><select v-model.number="index" aria-label="Растение для полива">
     <option v-for="v in list" :key="v.i" :value="v.i">{{v.i+1}} · {{plantName(v.p)}}</option>
    </select>
    <small>{{plant.stored?'Порций созрело · '+plant.stored:'Сбор через '+seconds(plant.next-s.clock)}}</small></div>
    <button class="secondary" aria-label="Собрать урожай" :disabled="!plant.stored" @click="collect">Сбор +{{yieldAt(s,index)}}</button>
   </div>
   <div class="paths">
    <button v-for="k in 3" :key="k" :aria-label="paths[k]" :aria-pressed="path===k" @click="focus(k)">
     <img :src="icons[k-1]" alt=""><b>{{paths[k]}}</b>
     <small>{{tier(points(plant,k))}} / 3 {{active===k?'✦':''}}</small>
     <i><em :style="{width:100*points(plant,k)/(goals[tier(points(plant,k))]||maxXP)+'%'}"></em></i>
    </button>
   </div>
   <div class="status-line"><b>{{active===path?'✦ Активно':level?'Изучено':'Первая ступень'}}</b><span>{{level===3?'Максимум':mix.xp+' / '+goals[level]+' опыта'}}</span></div>
   <p class="hint">{{effect}}</p>
   <CrownPreview :key="index" :plant="plant" :path="path"/>
   <button v-if="level&&active!==path" class="secondary wide" @click="act(()=>activate(plant!,path),'Выбрано · '+paths[path])">Включить бесплатно · {{paths[path]}}</button>
   <div v-if="plant.charges" class="steep">
    <img :src="art('bottle',plant.tonic)" alt="">
    <div><b>{{recipes[plant.tonic].name}} · осталось {{plant.charges}}</b>
     <small v-if="plant.care?.rate">{{wingNames[plant.care.wing]}} · {{paths[pathOf(plant.tonic)]}} +{{plant.care.rate}} опыта за порцию</small>
     <small v-else>Обычный полив даёт только урожай.</small>
     <small>Собери оставшиеся порции перед новым поливом.{{plant.gift===2?' Для Живого источника нужен ручной сбор.':''}}</small>
    </div>
   </div>
   <template v-else-if="mix.gain">
    <div class="blend">
     <label><img :src="art('bottle',mix.id)" alt=""><select v-model.number="slot" aria-label="Флакон" @change="recommend">
      <option v-for="v in choices" :key="v.slot" :value="v.slot" :title="grades[v.slot%5].name">{{v.label}}</option>
     </select></label>
     <label><img :src="wingArt(wing)" alt=""><select v-model.number="wing" aria-label="Бабочка" :disabled="!wings.length">
      <option v-if="!wings.length" :value="wing">Забери бабочек из ловушки</option>
      <option v-for="k in wings" :key="k" :value="k">{{wingNames[k]}} ×{{s.wings[k]}} · +{{strength(s,k,mix.id)}} опыта</option>
     </select></label>
     <div class="cost" :class="{missing:!s.materials[mix.item]}"><img :src="art('plant',mix.item*4)" alt="">{{resources[mix.item]}} · {{s.materials[mix.item]}} в запасе</div>
     <small v-if="mix.ready">Расход по 1 шт. За порцию +{{waterBonus(plant,mix.id)}} к урожаю и +{{mix.rate}} опыта. Всего до +{{mix.gain}} опыта за {{mix.charges}} порц.</small>
     <small v-if="wings.length">{{affinity(wing,mix.id)?'Бабочка подходит к рецепту (+1).':'Бабочка без бонуса рецепта.'}} {{mastered(s.net.best,wing)?'Рекорд ловли (+1).':''}}</small>
    </div>
    <button v-if="mix.ready" class="primary wide" @click="water">Смешать и полить</button>
    <template v-else>
     <button v-if="!s.bottles[slot]" class="primary wide" @click="emit('brew',mix.id)">К рецепту · {{recipes[mix.id].name}}</button>
     <button v-if="!wings.length" class="secondary wide" @click="emit('trap',bank(index))">Забрать улов</button>
     <template v-if="!s.materials[mix.item]">
      <button v-if="s.beds[source]?.stored" class="secondary wide" @click="harvestSource">Собрать · {{plantName(s.beds[source]!)}}</button>
      <button v-else-if="source>=0" class="secondary wide" @click="emit('plant',source)">{{plantName(s.beds[source]!)}} · через {{seconds(s.beds[source]!.next-s.clock)}}</button>
      <button v-else class="secondary wide" @click="emit('plant',vacant)">Нужен источник · {{families[mix.item]}}</button>
     </template>
    </template>
   </template>
   <details><summary>Как развивать растение</summary>
    <p class="hint">Выбери направление, затем флакон и бабочку. Зелье задаёт направление, его качество даёт от 3 до 7 порций. Любая обычная или редкая бабочка даёт 1 опыт за порцию. Совпадение с рецептом и три попадания в одной серии добавляют ещё по 1.</p>
    <p class="hint">Ступени открываются на 3, 12 и 30 очках опыта. Первая открытая ветка включится сама. Одновременно работает одна ветка на растение. Сменить её можно бесплатно.</p>
    <button class="secondary wide" @click="emit('net',bank(index))">Ловля на лету</button>
   </details>
  </template>
  <template v-else>
   <CrownPreview :path="1"/>
   <p class="hint">Сначала дай растению стихию. Затем выбери, что усиливать поливом — урожай, улов или энергию в бою.</p>
   <button class="primary wide" @click="emit('plant',firstBed<0?4:firstBed)">К растениям</button>
  </template>
 </section>
</template>
<style scoped src="./care.css"></style>
