<script setup lang="ts">
import PlantPortrait from '../PlantPortrait.vue'
import {computed,ref} from 'vue'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {plantName} from '../evolution'
import {elements,colors} from '../catalog'
import {roles,draft,put,selected,profile,assign} from './squad'
const p=defineProps<{s:Grove,act:Action,challenge:boolean}>()
const emit=defineEmits<{back:[],apply:[custom:boolean]}>()
const slots=ref(draft(p.s))
const role=ref(0)
const list=computed(()=>p.s.beds.flatMap((plant,i)=>plant?[{i,plant,stats:profile(plant)}]:[]))
const info=computed(()=>list.value.find(x=>x.i===slots.value[role.value]))
const resting=computed(()=>p.s.stock.filter(f=>f.role!==undefined))
function apply(custom:boolean){
 if(p.act(()=>assign(p.s,custom?slots.value:[]),''))emit('apply',custom)
}
</script>
<template>
 <section class="picker">
  <div class="book-title"><button aria-label="Отменить выбор" @click="emit('back')">‹</button><h2>Мой отряд</h2><span></span></div>
  <p class="hint">{{challenge?'Против Терновника нужен свой отряд. ':''}}Выбери роль и растение с поляны. Если оно уже в отряде, растения обменяются ролями.</p>
  <div class="roles">
   <button v-for="(name,k) in roles" :key="k" :aria-pressed="k===role" :aria-label="'Роль · '+name" @click="role=k">
    <b>{{name}}</b>
    <template v-if="s.beds[slots[k]]"><PlantPortrait :plant="s.beds[slots[k]]!"/><small>{{plantName(s.beds[slots[k]]!)}}</small></template>
    <span v-else>＋</span>
   </button>
  </div>
  <div class="info" v-if="info">
   <b :style="{color:colors[info.stats.element]}">{{roles[role]}} · {{plantName(info.plant)}} · №{{info.i+1}}</b>
   <small v-for="line of info.stats.notes" :key="line">{{line}}</small>
  </div>
  <small v-if="resting.length" class="missing">В питомнике · {{resting.map(plantName).join(', ')}}. При сохранении состава их заменят выбранные растения.</small>
  <small v-if="list.length<3" class="missing">Нужны три растения. Посади недостающие или верни их из питомника.</small>
  <button class="primary wide" :disabled="!selected(s,slots)" @click="apply(true)">{{challenge?'Вызвать Терновника':'Сохранить отряд'}}</button>
  <h3>На поляне · {{list.length}}</h3>
  <div class="roster">
   <button v-for="v in list" :key="v.i" :aria-label="plantName(v.plant)+' · место '+(v.i+1)" :aria-pressed="slots[role]===v.i" @click="slots=put(slots,role,v.i)">
    <PlantPortrait :plant="v.plant"/>
    <span><b>{{plantName(v.plant)}}</b><small :style="{color:colors[v.stats.element]}">№{{v.i+1}} · {{slots.includes(v.i)?roles[slots.indexOf(v.i)]:v.stats.element?elements[v.stats.element]:'Росток'}}</small></span>
   </button>
  </div>
  <p class="hint">Бонусы действуют только в ход выбранного растения. На поляне оно продолжит расти и давать урожай.</p>
  <button class="secondary wide" @click="apply(false)">Вернуть учебный отряд</button>
 </section>
</template>
<style scoped>
.picker .hint{margin:9px 0}
.roles,.roster{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.picker .roles button,.picker .roster button{display:flex;align-items:center;min-width:0;background:#102b2699;border-radius:13px;border:1px solid #bed5a04d;padding:7px 3px}
.picker .roles button{flex-direction:column}
.picker button[aria-pressed=true]{border-color:#fbd790;background:radial-gradient(ellipse,#596c41,#253726)}
.roles img{width:90%;height:clamp(60px,16vw,80px);object-fit:contain;margin:3px 0}
.roles small,.roster b{overflow-wrap:anywhere;max-width:100%}
.roles span{font-size:30px;margin:auto}
.info{margin:9px 0;padding:10px;background:#102d27;border-radius:12px;border-left:3px solid #97ac71}
.roster{grid-template-columns:repeat(2,minmax(0,1fr))}
.roster button{gap:5px;text-align:left}
.roster img{flex:none;width:29%;height:48px;object-fit:contain}
.roster span{min-width:0}
.roster b{font-size:12px}
</style>
