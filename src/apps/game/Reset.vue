<script setup lang="ts">
import {ref} from 'vue'
import type {Progress} from '../progress/session'
import {formationKey} from './expedition/formation'

const props=defineProps<{progress:Progress}>()
const modal=ref<HTMLDialogElement>()
const busy=ref(false),error=ref('')
async function confirm(){
 if(busy.value)return
 busy.value=true
 error.value=''
 try{
  await props.progress.reset()
 }catch(e){
  error.value=e instanceof Error?e.message:'Не удалось сбросить прогресс'
  busy.value=false
  return
 }
 try{localStorage.removeItem(formationKey)}catch{ /* Game data is already committed. */ }
 location.reload()
}
</script>
<template>
 <section class="restart">
  <button class="danger" :disabled="!progress.current.value" @click="error='';modal?.showModal()">Сбросить весь прогресс</button>
  <dialog ref="modal" aria-labelledby="reset-title" @cancel="busy&&$event.preventDefault()">
   <h2 id="reset-title">Начать игру заново?</h2>
   <p>Удалятся все героини, ресурсы, постройки, история операций и пройденные этапы. Стартовый подарок снова появится в уведомлениях.</p>
   <p>Записи Pip-Boy сохранятся. Награды за них повторно не выдаются.</p>
   <p>Сброс нельзя отменить. Копию игры можно заранее скачать в разделе «Инвентарь» → «Архив».</p>
   <p v-if="error" role="alert">{{error}}</p>
   <button autofocus :disabled="busy" @click="modal?.close()">Отмена</button>
   <button class="danger" :disabled="busy" @click="confirm">{{busy?'Сбрасываем…':'Да, сбросить прогресс'}}</button>
  </dialog>
 </section>
</template>
<style scoped>
.restart{max-width:390px;margin:22px auto 0;border-top:1px solid #557078;padding-top:12px}
dialog{width:min(375px,94%);border:1px solid #ceaa76;border-radius:18px;background:#102638;color:#fff2d4;text-align:left;padding:18px;max-height:92dvh;overflow:auto}
dialog::backdrop{background:#030e1dd9}
h2{font:23px Georgia;margin:0}
p{font-size:14px;line-height:1.4;margin:11px 0}
#hub .restart button{width:100%;min-height:46px;margin-top:9px;padding:8px;border:1px solid #b49c71;border-radius:12px;color:#ffedc9;background:#264454;font-weight:600}
#hub .restart .danger{background:#421f2a;color:#ffc6b9;border-color:#ba7066}
#hub .restart dialog .danger{background:#932f34;color:#fff}
</style>
