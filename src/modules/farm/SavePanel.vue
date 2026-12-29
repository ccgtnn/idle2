<script setup lang="ts">
import {ref} from 'vue'
import type {SnapshotStatus} from '../../core/browser-snapshot'
const p=defineProps<{status:SnapshotStatus,problem:string,backup:boolean}>()
const emit=defineEmits<{save:[],export:[],import:[text:string],restore:[]}>()
const file=ref<HTMLInputElement|null>(null)
const pending=ref<'import'|'restore'|null>(null),text=ref(''),error=ref('')
const labels:Record<SnapshotStatus,string>={
 ready:'Автосохранение включено',saved:'Прогресс сохранён',unavailable:'Автосохранение недоступно',
 conflict:'Обнаружена другая вкладка',protected:'Локальная копия защищена'
}
async function choose(e:Event){
 const input=e.target as HTMLInputElement
 const picked=input.files?.[0];input.value=''
 if(!picked)return
 if(picked.size>1_000_000){error.value='Файл слишком большой';return}
 try{text.value=await picked.text();pending.value='import';error.value=''}catch{error.value='Не удалось прочитать файл'}
}
function apply(){
 if(pending.value==='import')emit('import',text.value)
 if(pending.value==='restore')emit('restore')
 pending.value=null;text.value=''
}
</script>
<template>
<details class="save-panel">
 <summary>Сохранение партии <span>{{status==='saved'?'✓':status==='ready'?'авто':'!'}}</span></summary>
 <div class="save-state" :class="status"><b>{{labels[status]}}</b><span>Вне игры время не идёт.</span></div>
 <p v-if="problem" class="save-problem" role="alert">{{problem}}</p>
 <div class="save-actions">
  <button :disabled="status==='conflict'||status==='protected'||status==='unavailable'" @click="emit('save')">Сохранить сейчас</button>
  <button @click="emit('export')">Экспорт файла</button>
  <button @click="file?.click()">Импорт файла</button>
  <button v-if="backup" @click="pending='restore'">Резервная копия</button>
  <input ref="file" type="file" accept=".json,application/json" hidden @change="choose">
 </div>
 <p v-if="error" role="alert">{{error}}</p>
 <div v-if="pending" class="save-confirm">
  <p>{{pending==='import'?'Заменить текущую партию данными из файла?':'Вернуться к предыдущей локальной копии?'}}</p>
  <button @click="apply">Подтвердить загрузку</button><button @click="pending=null;text=''">Отмена</button>
 </div>
 <p class="save-note">Экспортируй JSON для переноса в другой браузер или новую HTML-версию.</p>
</details>
</template>
<style>
article .save-panel{margin:6px 0;padding:7px;border:1px solid #96b68a73;background:#083d39;border-radius:11px}
.save-panel summary{color:#ffdfa1;font-size:13px;padding:5px 0;cursor:pointer}
.save-panel summary>span{float:right;color:#b8e8b0;font-size:12px}
.save-state{display:grid;gap:3px;padding:5px 0;color:#b7e3af;font-size:12px}
.save-state span,.save-note{font-size:11px;font-weight:500;color:#c0dacf}
.save-state.unavailable,.save-state.conflict,.save-state.protected,.save-problem{color:#ffc6a3}
.save-problem{font-size:11px;line-height:1.2}
.save-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
article .save-actions button{width:100%;min-height:44px;margin:0;background:#145648;text-align:center;font-size:12px;padding:5px}
.save-actions input{display:none}
.save-confirm{display:grid;gap:4px;border-top:1px solid #86ad8e;padding-top:5px;margin-top:5px}
.save-confirm p{font-size:12px;color:#ffe0a4}.save-confirm button{font-size:12px;min-height:44px}
</style>
