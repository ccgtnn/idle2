<script setup lang="ts">
import {computed,watch} from 'vue'
import {historyPage} from './history-page'
import {clock} from '../../core/time'
import {label,sleepTime} from './calendar'
import {historyByDay,type Entry,type Diary} from './index'
import type {Training} from './training'

const props=defineProps<{rows:Diary}>()
const emit=defineEmits<{choose:[date:string],edit:[entry:Entry]}>()
const days=computed(()=>historyByDay(props.rows))
const requested=defineModel<number>('page',{required:true})
const view=computed(()=>historyPage(days.value,requested.value))
watch(()=>view.value.page,page=>{requested.value=page},{immediate:true})
function describe(t:Training){
 return [t.strength?'Силовая':'',t.pushups?'Отжимания '+t.pushups:'',t.squats?'Приседания '+t.squats:'',t.abs?'Пресс '+t.abs:''].filter(Boolean).join(' · ')
}
</script>

<template>
 <h2>История</h2>
 <nav v-if="view.pages>1" aria-label="Страницы истории">
  <button aria-label="Самые новые" :disabled="view.page===1" @click="requested=1">«</button>
  <button aria-label="Новее" :disabled="view.page===1" @click="requested--">‹</button>
  <span aria-live="polite">{{view.page}} / {{view.pages}}</span>
  <button aria-label="Старее" :disabled="view.page===view.pages" @click="requested++">›</button>
  <button aria-label="Самые старые" :disabled="view.page===view.pages" @click="requested=view.pages">»</button>
 </nav>
 <p v-if="!days.length">Пока нет записей. Добавьте первую в дневнике.</p>
 <section v-for="{date,entries,stats} in view.visible" :key="date" :data-day="date">
  <button class="date" @click="emit('choose',date)">
   <b>{{label(date)}} {{date.slice(0,4)}}</b><span>{{stats.stage}} / 3　›</span>
  </button>
  <button v-for="r in entries" :key="r.id" class="record"
   @click="r.kind==='training'?emit('choose',date):emit('edit',r)">
   <template v-if="r.kind==='sleep'">
    <span>Сон · {{clock(r.start)}} – {{clock(r.end)}}</span>
    <small>{{sleepTime(stats.sleep)}} · {{stats.score?.toFixed(1).replace('.',',')}} / 10</small>
   </template>
   <template v-else-if="r.kind==='training'">
    <span>{{describe(r)}}</span><small>Тренировка</small>
   </template>
   <template v-else>
    <span>{{r.title}} · {{r.done?'Выполнено':'В плане'}}</span><small>×{{r.importance}}</small>
   </template>
  </button>
 </section>
</template>

<style scoped>
h2{font:700 14px monospace;letter-spacing:1px;text-transform:uppercase;color:var(--dim);margin:15px 0 9px}
p{font:14px monospace;color:var(--dim)}
section{border:1px solid var(--line);margin:0 0 15px}
button{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;text-align:left;min-height:46px;padding:10px;border:0;border-radius:0;color:var(--ink);font:inherit;background:none}
nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font:14px monospace}
nav button{width:44px;justify-content:center;background:var(--field);font-size:22px}
nav button:disabled{opacity:.45}
.date{background:var(--field);text-transform:uppercase}
.record{border-top:1px solid #214c2b;font-size:14px}
.record span{overflow-wrap:anywhere}
small{letter-spacing:0;white-space:nowrap;color:var(--dim);font-size:12px}
button:active,button:focus-visible{background:var(--ink);color:var(--black)}
button:is(:active,:focus-visible) small{color:inherit}
@media(max-width:380px){
 .record{flex-wrap:wrap;gap:4px 10px}
}
</style>
