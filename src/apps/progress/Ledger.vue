<script setup lang="ts">
import {ref,shallowRef,watch} from 'vue'
import {calendarDate,clock} from '../../core/time'
import {catalog,owned,type Item} from '../../modules/inventory/wallet'
import type {Progress} from './session'
import type {Entry} from './history'
import type {Position} from './ledger-page'
import Loot from './Loot.vue'
const props=defineProps<{progress:Progress,item?:Item,altar?:boolean}>()
const filter=ref(props.item),source=ref<Entry['source']|'Все'>('Все')
const rows=shallowRef<Entry[]>([]),next=shallowRef<Position>()
const busy=ref(false),error=ref('')
let controller:AbortController

async function load(signal:AbortSignal,from?:Position){
 busy.value=true
 error.value=''
 try{
  const page=await props.progress.historyPage({
   source:source.value,altar:props.altar,item:filter.value,from,signal,
  })
  if(signal.aborted)return
  rows.value=from?[...rows.value,...page.rows]:page.rows
  next.value=page.next
 }catch(e){
  if(!signal.aborted)error.value=e instanceof Error?e.message:'История недоступна'
 }finally{
  if(!signal.aborted)busy.value=false
 }
}
function more(){
 if(!busy.value&&next.value)void load(controller.signal,next.value)
}
const allSources=['Все','Дом','Подземелье','Pip-Boy','Поход','Алтарь','Прокачка','Кузница'] as const
const heroSources=['Все','Алтарь','Прокачка','Кузница'] as const
watch([()=>props.progress.current.value,source,filter,()=>props.altar],(_,__,cleanup)=>{
 const request=new AbortController()
 controller=request
 cleanup(()=>request.abort())
 rows.value=[]
 next.value=undefined
 void load(request.signal)
},{immediate:true})
</script>
<template>
 <div class="sources">
  <button v-for="s in (altar?heroSources:allSources)" :key="s" :aria-pressed="source===s" @click="source=s">{{s}}</button>
 </div>
 <button v-if="filter" class="tag" @click="filter=undefined">{{catalog[filter][0]}} ×</button>
 <p v-if="error" role="alert">{{error}}</p>
 <p v-if="!busy&&!error&&!rows.length" class="gilt">Пока нет операций.</p>
 <template v-else>
  <article class="gilt" v-for="r of rows" :key="r.key">
   <strong>{{r.title}}</strong>
   <p>{{calendarDate(r.at)}} · {{clock(r.at)}} Екб · {{r.info}}</p>
   <Loot v-if="owned(r.amounts).length" :items="r.amounts"/>
   <div class="cost" v-if="r.cost&&owned(r.cost).length">Потрачено<Loot :items="r.cost" debit/></div>
  </article>
  <p v-if="busy" role="status">Загружаем историю…</p>
  <button v-else-if="next" @click="more">Показать ещё</button>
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
