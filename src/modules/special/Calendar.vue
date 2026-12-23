<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {shiftMonth,monthDays} from '../../core/calendar'
import {months,label} from './calendar'
const props=defineProps<{selected:string,today:string,marked:Set<string>}>()
const emit=defineEmits<{choose:[date:string],close:[]}>()
const dialog=ref<HTMLDialogElement>()
const month=ref(shiftMonth(props.selected,0))
const days=computed(()=>monthDays(month.value))
const title=computed(()=>months[Number(month.value.slice(5,7))-1]+' '+month.value.slice(0,4))
onMounted(()=>dialog.value?.showModal())
</script>
<template>
 <dialog ref="dialog" aria-label="Календарь" @cancel.prevent="emit('close')" @click.self="emit('close')">
  <section>
   <header>Дневник / Дата<button aria-label="Закрыть" @click="emit('close')">×</button></header>
   <nav>
    <button aria-label="Предыдущий месяц" @click="month=shiftMonth(month,-1)">‹</button>
    <b aria-live="polite">{{title}}</b>
    <button aria-label="Следующий месяц" :disabled="shiftMonth(month,1)>today" @click="month=shiftMonth(month,1)">›</button>
   </nav>
   <div class="days">
    <span v-for="d in ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']" :key="d">{{d}}</span>
    <template v-for="(date,i) in days" :key="date||i">
     <button v-if="date" :disabled="date>today" :aria-label="label(date)+' '+date.slice(0,4)"
      :data-date="date" :aria-pressed="date===selected" :aria-current="date===today?'date':undefined"
      :class="{marked:marked.has(date)}" @click="emit('choose',date)">{{Number(date.slice(8))}}</button>
     <span v-else/>
    </template>
   </div>
   <footer>• Есть записи<button @click="emit('choose',today)">Сегодня</button></footer>
  </section>
 </dialog>
</template>
<style scoped>
dialog{padding:0;margin:auto;width:min(94vw,400px);max-width:none;max-height:94dvh;color:var(--ink);background:var(--black);border:1px solid currentColor;box-shadow:0 0 18px #53ff7833;font:inherit}
dialog::backdrop{background:#000c}
section{padding:0 10px;background:repeating-linear-gradient(0deg,#58ff7108 0 1px,transparent 1px 3px)}
header,footer,nav{text-transform:uppercase;color:var(--dim);letter-spacing:1px;font:inherit;border-bottom:1px solid var(--line);margin:0}
header,footer{font-size:12px;padding:0 5px;background:none}
footer{border:0;border-top:1px solid var(--line);margin-top:6px}
nav{padding:6px 0;color:var(--ink)}
button{border:0;border-radius:0;min-height:44px;padding:0;background:none;color:var(--ink);font:inherit;position:relative}
nav button,header button{flex:none;width:44px;font-size:26px}
footer button{font-size:15px;text-transform:uppercase;font-weight:bold;padding:0 8px}
.days{display:grid;grid-template-columns:repeat(7,1fr);text-align:center}
span{color:var(--dim);font-size:13px;padding:9px 0}
button[aria-current]{outline:1px solid var(--dim);outline-offset:-3px}
button:disabled{opacity:.32}
button[aria-pressed=true],button:enabled:active{color:var(--black);background:var(--ink);text-shadow:none}
.marked::after{content:'';position:absolute;bottom:5px;left:calc(50% - 2px);width:4px;height:4px;background:currentColor}
</style>
