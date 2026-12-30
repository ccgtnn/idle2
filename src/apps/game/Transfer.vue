<script setup lang="ts">
import {ref,shallowRef,computed} from 'vue'
import {includeDescent,restoredGame} from './descent'
import {pack,unpack} from './archive'
import {readOriginal} from '../../modules/special/personal'
import {currentTime} from '../../core/live-clock'
import {openProgress,install} from '../progress/storage'
import type {Game} from '../progress/settle'
import type {Progress} from '../progress/session'
const props=defineProps<{progress:Progress,download:(text:string)=>void}>()
const pending=shallowRef<Awaited<ReturnType<typeof unpack>>>()
const busy=ref(false),message=ref('')
function empty(s:Game){
 return !s.house&&!s.frozen&&s.revision===0&&!s.rows.length&&!s.limits.lastId&&!Object.keys(s.limits.paid).length&&
  !Object.keys(s.limits.baseline).length&&!Object.keys(s.wallet).length&&!s.recent.length
}
const available=computed(()=>props.progress.current.value&&empty(props.progress.current.value)&&!props.progress.warning.value)
async function exportGame(){
 busy.value=true
 try{props.download(await pack(includeDescent(await props.progress.archive())))}
 catch{message.value='Не удалось проверить полную копию'}
 finally{busy.value=false}
}
async function inspect(el:HTMLInputElement){
 const file=el.files?.[0]
 if(!file)return
 el.value=''
 busy.value=true
 message.value=''
 pending.value=undefined
 try{pending.value=await unpack(await file.text(),currentTime())}
 catch{message.value='Архив повреждён или несовместим. Профиль не изменён.'}
 finally{busy.value=false}
}
async function confirm(){
 if(!pending.value||!available.value||busy.value)return
 busy.value=true
 try{
  const db=await openProgress('idle2.game.v2')
  try{await install(db,readOriginal,empty,{...pending.value.copy,current:restoredGame(pending.value.copy.current)})}
  finally{db.close()}
  location.reload()
 }catch{
  pending.value=undefined
  message.value='Восстановление отменено. Проверьте свободное место и убедитесь, что профиль пуст.'
  busy.value=false
 }
}
</script>
<template>
 <button :disabled="busy" @click="exportGame">Скачать полную копию игры</button>
 <p>В архиве личный дневник, остатки и все квитанции. Храните файл в безопасном месте.</p>
 <label v-if="available">Открыть архив игры<input :disabled="busy" type="file" accept=".json,application/json" @change="inspect($event.target as HTMLInputElement)"></label>
 <p v-else>Восстановление архива доступно только в пустом профиле.</p>
 <p role="status">{{message}}</p>
 <section v-if="pending&&available">
  <b>Восстановить игру в этом профиле?</b>
  <p v-if="pending.legacy">Старый архив без контрольной суммы. Сверены записи и начисления.</p>
  <p v-else>Контрольная сумма и начисления проверены.</p>
  <p>Глава {{pending.copy.current.maxReachedChapter}} · Записей {{pending.copy.current.rows.length}} · Кристаллов {{pending.copy.current.wallet.crystals??0}}</p>
  <p>После переноса игра перезапустится. Открывайте только собственные копии.</p>
  <button :disabled="busy" @click="confirm">Восстановить игру</button>
  <button :disabled="busy" @click="pending=undefined">Отмена</button>
 </section>
</template>
<style scoped>
label,input,button{display:block;width:100%;margin-top:8px}
section{padding:12px;border:1px solid #edcb8a;border-radius:12px}
</style>

