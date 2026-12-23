<script setup lang="ts">
import {ref,shallowRef} from 'vue'
import {downloadJSON} from '../../core/local-file'
import {encode,decode} from './archive'
import type {Diary} from './index'
const props=defineProps<{rows:Diary,today:string}>()
const emit=defineEmits<{restore:[value:Diary]}>()
const pending=shallowRef<Diary>()
const message=ref('')
async function inspect(input:HTMLInputElement){
 const file=input.files?.[0]
 if(!file)return
 input.value=''
 pending.value=undefined
 message.value=''
 try{
  pending.value=decode(await file.text(),props.today)
 }catch{message.value='Файл не подходит. Дневник не изменён.'}
}
function restore(){
 if(!pending.value)return
 emit('restore',pending.value)
 pending.value=undefined
 message.value='Копия открыта. Проверьте статус сохранения внизу.'
}
</script>
<template>
 <details>
  <summary>Резервная копия</summary>
  <p>Перед сменой браузера или файла HTML скачайте дневник. В копии личные данные без шифрования.</p>
  <button @click="downloadJSON('Idle-II-'+today+'.json',encode(rows))">Скачать JSON</button>
  <label>Открыть копию<input type="file" accept=".json,application/json" @change="inspect($event.target as HTMLInputElement)"></label>
  <template v-if="pending">
   <p>Заменить весь дневник? Сейчас записей — {{rows.length}}, в копии — {{pending.length}}. Отменить замену нельзя.</p>
   <button @click="restore">Заменить дневник</button>
   <button @click="pending=undefined">Отмена</button>
  </template>
  <p role="status">{{message}}</p>
 </details>
</template>
<style scoped>
summary{padding:12px 0;cursor:pointer;color:var(--ink)}
details{border-bottom:1px solid var(--line)}
input{display:block;width:100%;padding:10px 0}
button{background:var(--field);color:var(--ink);border:1px solid var(--line);padding:12px;width:100%;margin-bottom:8px}
</style>
