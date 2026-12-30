<script setup lang="ts">
import {ref,computed,shallowRef,watch} from 'vue'
import {calendarDate,clock} from '../../core/time'
import {catalog,owned,type Item} from '../../modules/inventory/wallet'
import type {Progress} from './session'
import type {Entry} from './history'
import Loot from './Loot.vue'
const props=defineProps<{progress:Progress,item?:Item,altar?:boolean}>()
const filter=ref(props.item),source=ref('Все'),limit=ref(15)
const rows=shallowRef<Entry[]>([]),message=ref('')
const visible=computed(()=>rows.value.filter(r=>(source.value==='Все'?(!props.altar||r.source==='Алтарь'||r.source==='Прокачка'||r.source==='Кузница'):source.value===r.source)&&
 (!filter.value||r.amounts[filter.value]||r.cost?.[filter.value])))
watch(()=>props.progress.current.value?.revision,async(_,__,cleanup)=>{
 let active=true
 cleanup(()=>{active=false})
 message.value='Загружаем историю…'
 try{
  const list=await props.progress.history()
  if(active){rows.value=list;message.value=''}
 }catch(e){if(active)message.value=e instanceof Error?e.message:'История недоступна'}
},{immediate:true})
</script>
<template>
 <div class="sources">
  <button v-for="s in (altar?['Все','Алтарь','Прокачка','Кузница']:['Все','Дом','Подземелье','Pip-Boy','Поход','Алтарь','Прокачка','Кузница'])" :key="s" :aria-pressed="source===s" @click="source=s;limit=15">{{s}}</button>
 </div>
 <button v-if="filter" class="tag" @click="filter=undefined">{{catalog[filter][0]}} ×</button>
 <p v-if="message">{{message}}</p>
 <p class="gilt" v-else-if="!visible.length">Пока нет операций.</p>
 <template v-else>
  <article class="gilt" v-for="r of visible.slice(0,limit)" :key="r.key">
   <strong>{{r.title}}</strong>
   <p>{{calendarDate(r.at)}} · {{clock(r.at)}} Екб · {{r.info}}</p>
   <Loot v-if="owned(r.amounts).length" :items="r.amounts"/>
   <div class="cost" v-if="r.cost&&owned(r.cost).length">Потрачено<Loot :items="r.cost" debit/></div>
  </article>
  <button v-if="visible.length>limit" @click="limit+=15">Показать ещё</button>
 </template>
</template>
<style scoped>
.sources{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
.sources button{flex:1;white-space:nowrap;font-size:13px;padding:3px}
.tag{margin-bottom:10px}
article{margin:19px 0 5px}
strong{color:#ffe4ab}
p{color:#c0cfe4;font-size:13px;margin:5px 0 9px}
article :deep(.loot){justify-content:flex-start}
.cost{border-top:1px solid #ffffff20;padding-top:8px;margin-top:7px;font-size:13px;color:#ffc7a8}
.cost :deep(b){color:#ffc7a8}
</style>
