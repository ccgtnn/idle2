<script setup lang="ts">
import {ref} from 'vue'
import type {Progress} from '../progress/session'
import {starterItems} from '../progress/starter'
import Loot from '../progress/Loot.vue'
import mail from './icons/mail.webp'

const props=defineProps<{progress:Progress}>()
const emit=defineEmits<{altar:[]}>()
const busy=ref(false),error=ref('')
const {current}=props.progress
async function claim(){
 if(busy.value||current.value?.starterClaimed)return
 error.value=''
 busy.value=true
 try{
  await props.progress.starter()
  emit('altar')
 }catch(e){error.value=e instanceof Error?e.message:'Не удалось забрать подарок'}
 finally{busy.value=false}
}
</script>
<template>
 <section class="letter" v-if="current">
  <img :src="mail" alt="">
  <h2>Стартовый подарок</h2>
  <p>Добро пожаловать в Фелларию! Этих билетов хватит на два обычных призыва по 10. Золото и опыт пригодятся для прокачки отряда.</p>
  <Loot :items="starterItems" labels/>
  <p v-if="error" role="alert">{{error}}</p>
  <p v-if="current.starterClaimed" role="status">Подарок получен</p>
  <button v-else :disabled="busy" @click="claim">{{busy?'Получаем…':'Забрать подарок'}}</button>
 </section>
 <p v-else>{{progress.warning.value||'Загрузка…'}}</p>
</template>
<style scoped>
.letter{max-width:400px;margin:auto;padding:14px 16px 18px;border:1px solid #bb985e;border-radius:17px;background:radial-gradient(ellipse at 50% 0,#245350,#10283b 65%);box-shadow:inset 0 0 0 4px #0c202e,inset 0 0 0 5px #937649;color:#fdf2d3}
img{width:64px}
h2{font:23px Georgia;color:#ffdda4;margin:2px 0}
p{font-size:14px;line-height:1.4;margin:10px 0 14px}
.letter :deep(.labels){grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.letter :deep(.labels div){display:flex;flex-direction:column;padding:9px 0;gap:4px}
.letter :deep(.labels span){font-size:11px;white-space:nowrap}
.letter :deep(.labels i){width:34px;height:34px}
#hub #sheet .letter button{background:linear-gradient(#ffe3a3,#dfa955);color:#382312;border:1px solid #ffe7b1;border-radius:12px;font-weight:bold;width:100%;margin-top:15px;min-height:46px}
p[role=status]{color:#a8edcb;font-weight:600;margin:16px 0 2px}
</style>
