<script setup lang="ts">
import {computed,ref,watchEffect} from 'vue'
import {type Garden,blooming,previewCross} from './index'
import {label,tiers,tier} from './catalog'
import FlowerArt from './FlowerArt.vue'
const p=defineProps<{s:Garden,selected:number|null}>()
const emit=defineEmits<{start:[a:number,b:number],claim:[]}>()
const adults=computed(()=>p.s.cells.flatMap((f,i)=>blooming(f,p.s.clock)?[{i,id:f.cultivar}]:[]))
const ids=computed(()=>adults.value.map(x=>x.i))
const a=ref(p.selected??-1),b=ref(-1)
watchEffect(()=>{
 if(!ids.value.includes(a.value))a.value=ids.value[0]??-1
 if(!ids.value.includes(b.value)||a.value===b.value)b.value=ids.value.find(i=>i!==a.value)??-1
})
const result=computed(()=>previewCross(p.s,a.value,b.value))
const left=computed(()=>p.s.cross?Math.max(0,Math.ceil((p.s.cross.readyAt-p.s.clock)/1000)):0)
</script>
<template>
 <h2>Селекция</h2>
 <template v-if="s.cross">
  <div class="specimen"><FlowerArt :id="s.cross.cultivar"/><div><b>{{label(s.cross.cultivar)}}</b><small>{{tiers[tier(s.cross.cultivar)]}}</small></div></div>
  <p class="hint">{{left?'Семена созревают в оранжерее.':'Новый сорт готов к посадке.'}}</p>
  <button class="primary wide" :disabled="left>0" @click="emit('claim')">{{left?'Созревание · '+left+' с':'Забрать семена'}}</button>
 </template>
 <template v-else>
  <p class="hint">Основной цветок определяет вид. Возьми другой вид той же или предыдущей редкости, чтобы открыть следующий сорт.</p>
  <label class="field-label">Основной цветок<select v-model.number="a" aria-label="Основной цветок"><option v-for="f in adults" :key="f.i" :value="f.i">{{label(f.id)}} · {{tiers[tier(f.id)]}} (#{{f.i+1}})</option></select></label>
  <label class="field-label">Опылитель<select v-model.number="b" aria-label="Опылитель"><option v-for="f in adults.filter(f=>f.i!==a)" :key="f.i" :value="f.i">{{label(f.id)}} · {{tiers[tier(f.id)]}} (#{{f.i+1}})</option></select></label>
  <div v-if="result!==null" class="specimen"><FlowerArt :id="result"/><div><small>Будущий сорт</small><b>{{label(result)}}</b><small>{{tiers[tier(result)]}} · {{14+tier(result)*6}} с</small></div></div>
  <p v-else class="hint">Нет совместимой пары. Нужно два разных цветущих вида подходящей редкости.</p>
  <button class="primary wide" :disabled="result===null" @click="emit('start',a,b)">Скрестить цветы</button>
  <p class="subtle">Родительские растения останутся в саду.</p>
 </template>
</template>
