<script setup lang="ts">
import {computed,onUnmounted,ref} from 'vue'
import {hourly,price,week} from '../modules/economy/production'
import {pending,type Command} from './progress/house'
import type {Progress} from './progress/session'
import Loot from './progress/Loot.vue'
const props=defineProps<{progress:Progress,now:()=>number,image?:string}>()
const {current}=props.progress
const h=computed(()=>current.value?.house)
const time=ref(Math.floor(props.now()))
const tick=setInterval(()=>time.value=Math.floor(props.now()),1000)
onUnmounted(()=>clearInterval(tick))
const due=computed(()=>h.value?pending(h.value,time.value):null)
const short=computed(()=>({
 gold:Math.max(0,price.gold-(current.value?.wallet.gold??0)-(due.value?.gold??0)),
 wood:Math.max(0,price.wood-(current.value?.wallet.wood??0)-(due.value?.wood??0))
}))
const busy=ref(false),msg=ref('')
async function execute(kind:Command){
 if(busy.value)return
 busy.value=true
 try{
  const r=await props.progress.building(kind)
  time.value=Math.floor(props.now())
  msg.value=(kind==='build'?'Дом построен':kind==='upgrade'?'Дом улучшен до II уровня':'Доход собран')+
   (r.earned.gold||r.earned.wood?' · +'+r.earned.gold+' золота, +'+r.earned.wood+' древесины':'')
 }catch(e){msg.value=e instanceof Error?e.message:'Не удалось записать изменения'}
 finally{busy.value=false}
}
const duration=(ms:number)=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(v=>String(v).padStart(2,'0')).join(':')
</script>
<template>
<section class="dwelling">
 <div v-if="image" class="crest" :class="{empty:!h,glow:h?.level===2}"><img :key="h?.level" :src="image" alt=""></div>
 <strong>{{h?'Уровень '+(h.level===1?'I':'II'):'Свободный участок'}}</strong>
 <p>В час · {{hourly[h?.level??1].gold}} золота и {{hourly[h?.level??1].wood.toLocaleString('ru')}} древесины</p>
 <button v-if="!h" :disabled="busy||!current" @click="execute('build')">Построить бесплатно</button>
 <template v-else-if="due">
  <div class="chest">Накоплено за {{duration(due.duration)}}
   <Loot :items="{gold:due.gold,wood:due.wood}"/>
   <small>{{due.duration===week?'Хранилище заполнено':'Вмещает до 168 часов добычи'}}</small>
   <button :disabled="busy||!(due.gold||due.wood)" @click="execute('collect')">Собрать</button>
  </div>
  <p>Запасы · {{current?.wallet.gold??0}} золота и {{current?.wallet.wood??0}} древесины</p>
  <template v-if="h.level===1">
   <strong>Уровень II</strong>
   <p>150 золота и 12,5 древесины в час</p>
   <button :disabled="busy||!!(short.gold||short.wood)" @click="execute('upgrade')">Улучшить за {{price.gold}} золота и {{price.wood}} древесины</button>
   <p v-if="short.gold||short.wood">Не хватает · {{[short.gold?short.gold+' золота':'',short.wood?short.wood+' древесины':''].filter(Boolean).join(', ')}}</p>
   <small>При улучшении накопленное зачислится по старой ставке.</small>
  </template>
 </template>
 <p role="status">{{msg||progress.warning.value}}</p>
</section>
</template>
<style scoped>
.dwelling{max-width:400px;margin:auto;text-align:center;color:#ffefcd;padding:6px}
.crest{margin:auto;width:104px}.crest img{width:100%;animation:raise .5s ease-out}
.empty{filter:grayscale(1);opacity:.55}.glow{filter:drop-shadow(0 0 12px #f9cb58)}
.chest{border:1px solid #b69362;background:#092733;padding:12px;border-radius:16px}
.chest :deep(.loot){justify-content:center;margin:9px auto}
button{margin:8px auto 2px;width:100%;background:linear-gradient(#f2d48b,#cc9046);color:#302511;font-weight:650}
button:disabled{opacity:.55}small{display:block;letter-spacing:0;font-size:13px;margin:6px}
strong{font:22px Georgia}p{margin:10px auto}
@keyframes raise{from{transform:translateY(12px) scale(.8);opacity:.4}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){.crest img{animation:none}}
</style>
