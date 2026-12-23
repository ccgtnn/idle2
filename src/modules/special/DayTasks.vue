<script setup lang="ts">
import type {Entry} from './index'
type Task=Extract<Entry,{kind:'task'}>
defineProps<{tasks:Task[]}>()
defineEmits<{edit:[task:Task],toggle:[task:Task]}>()
</script>
<template>
 <ul v-if="tasks.length" aria-label="Дела дня">
  <li v-for="task in tasks" :key="task.id" :data-task="task.id" :class="{done:task.done}">
   <button class="title" @click="$emit('edit',task)">
    <b :aria-label="'Важность '+task.importance">×{{task.importance}}</b>
    <span>{{task.title}}</span>
   </button>
   <button class="complete" :aria-pressed="task.done" @click="$emit('toggle',task)">
    {{task.done?'✓ Отменить':'Выполнено'}}
   </button>
  </li>
 </ul>
</template>
<style scoped>
ul{list-style:none;margin:0;padding:0}
li{display:flex;gap:8px;align-items:center;border-bottom:1px solid var(--line);padding:4px 0}
button{background:none;border-radius:0;color:inherit;font:inherit}
.title{display:flex;align-items:center;gap:8px;flex:1;min-width:0;text-align:left;border:none;padding:6px 2px}
b{font-size:13px;color:var(--dim)}
span{min-width:0;overflow-wrap:anywhere}
.done span{text-decoration:line-through;color:var(--dim)}
.complete{font-size:14px;padding:4px;width:104px;border:1px solid var(--ink);font-weight:bold}
.done .complete{border-color:var(--line);color:var(--dim)}
.complete:active,.complete:focus-visible{background:var(--ink);color:var(--black)}
</style>
