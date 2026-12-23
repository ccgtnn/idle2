<script setup lang="ts">
import {ref,shallowRef} from 'vue'
import {downloadJSON} from '../../core/local-file'
import {encode,importDiary} from './archive'
import type {Diary} from './index'
const props=defineProps<{now:()=>number,rows:Diary,draft:boolean,today:string,original:string|null,blocked:boolean,future:boolean,restore:(rows:Diary)=>string|Promise<string>}>()

const recovering=props.original!==null
const pending=shallowRef<Diary>()
const message=ref('')
async function inspect(input:HTMLInputElement){
 const file=input.files?.[0]
 if(!file)return
 input.value=''
 pending.value=undefined
 message.value=''
 try{
  pending.value=importDiary(await file.text(),props.now())
 }catch{message.value='Файл не подходит. Дневник не изменён.'}
}
async function confirmRestore(){
 if(!pending.value)return
 const issue=await props.restore(pending.value)
 if(issue){message.value='Замена не выполнена. '+issue;return}
 pending.value=undefined
 message.value='Дневник восстановлен и сохранён.'
}
</script>
<template>
 <details :open="recovering">
  <summary>Резервная копия</summary>
  <p>Перед сменой браузера или файла HTML скачайте дневник. В копии личные данные без шифрования.</p>
  <template v-if="original!==null">
   <p v-if="future">Для изменения записей откройте более новую версию игры.</p>
   <p v-else>Не удалось прочитать дневник. Сохраните исходный файл перед заменой. Записи этого сеанса тоже будут заменены.</p>
   <button @click="downloadJSON('Idle-II-original-'+today+'.json',original)">Скачать исходный файл</button>
  </template>
  <button v-else-if="!blocked&&!draft" @click="downloadJSON('Idle-II-'+today+'.json',encode(rows))">Скачать JSON</button>
  <template v-if="draft">
   <p v-if="original!==null||blocked">В черновике только записи этого сеанса. Он не заменяет исходный файл.</p>
   <button @click="downloadJSON('Idle-II-draft-'+today+'.json',encode(rows))">Скачать несохранённый черновик (JSON)</button>
  </template>
  <p v-if="blocked">Восстановление недоступно. Разрешите хранение данных и откройте файл заново.</p>
  <label v-else-if="!future">Открыть копию<input type="file" accept=".json,application/json" @change="inspect($event.target as HTMLInputElement)"></label>
  <template v-if="pending">
   <p>Заменить весь дневник? Импорт не выдаёт наград. Сейчас записей — {{rows.length}}, в копии — {{pending.length}}. Отменить замену нельзя.</p>
   <button @click="confirmRestore">Заменить дневник</button>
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
