<script setup lang="ts">
import {computed,onUnmounted,ref} from 'vue'
import HouseStaff from './HouseStaff.vue'
import {pool,type Hero} from '../core/cast'
import {rates,price,week,upgradeWait} from '../modules/economy/production'
import {pending,type Command} from './progress/house'
import type {Progress} from './progress/session'
import {playBuild} from './buildFx'
import Loot from './progress/Loot.vue'
const props=defineProps<{progress:Progress,now:()=>number,image?:string,away?:number}>()
const {current}=props.progress
const h=computed(()=>current.value?.house)
const count=computed(()=>h.value?.staff?.length??0)
const rate=computed(()=>rates(h.value?.level??1,count.value))
const upgraded=computed(()=>rates(2,count.value))
const time=ref(Math.floor(props.now()))
const tick=setInterval(()=>time.value=Math.floor(props.now()),1000)
onUnmounted(()=>clearInterval(tick))
const due=computed(()=>h.value?pending(h.value,time.value):null)
const short=computed(()=>({
 gold:Math.max(0,price.gold-(current.value?.wallet.gold??0)-(due.value?.gold??0)),
 wood:Math.max(0,price.wood-(current.value?.wallet.wood??0)-(due.value?.wood??0))
}))
const wait=computed(()=>due.value&&h.value?.level===1?upgradeWait(current.value?.wallet??{},due.value,count.value):0)
const effect=ref(0)
let disposed=false
onUnmounted(()=>{disposed=true})
const busy=ref(false),msg=ref('')
async function execute(kind:Command,hero?:Hero){
 if(busy.value)return
 busy.value=true
 try{
  const r=await props.progress.building(kind,hero)
  time.value=Math.floor(props.now())
  if((kind==='build'||kind==='upgrade')&&!disposed){
   effect.value++
   playBuild()
  }
  msg.value=(hero?pool[hero].name+(kind==='assign'?' помогает в доме':' свободна'):kind==='build'?'Дом построен':kind==='upgrade'?'Дом улучшен до II уровня':'Доход собран')+
   (r.earned.gold||r.earned.wood?' · +'+r.earned.gold+' золота, +'+r.earned.wood+' древесины':'')
 }catch(e){msg.value=e instanceof Error?e.message:'Не удалось записать изменения'}
 finally{busy.value=false}
}
const elapsed=computed(()=>Math.max(0,time.value-(h.value?.at??time.value)))
const duration=(ms:number)=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(v=>String(v).padStart(2,'0')).join(':')
</script>
<template>
<section class="dwelling">
 <div v-if="image||effect" class="crest" :class="{empty:!h,glow:h?.level===2}"><img v-if="image" :key="h?.level" :src="image" alt="">
  <div v-if="effect" class="burst" :key="effect" aria-hidden="true">
   <i v-for="n in 22" :key="n" :class="{dust:n%3===0}" :style="{'--x':((n*53)%166-83)+'px','--y':-(n%3===0?12+n%19:42+n*31%80)+'px',animationDelay:n%6*28+'ms'}"></i>
  </div></div>
 <strong>{{h?'Уровень '+(h.level===1?'I':'II'):'Свободный участок'}}</strong>
 <p>В час · {{rate.gold}} золота и {{rate.wood.toLocaleString('ru')}} древесины</p>
 <button v-if="!h" :disabled="busy||!current" @click="execute('build')">Построить бесплатно</button>
 <template v-else-if="due">
  <div class="chest"><small v-if="away&&away>=60000">Вне игры · {{duration(away)}}</small>
   <small>С начала накопления · {{duration(elapsed)}}</small>
   Добыча за {{duration(due.duration)}}
   <Loot :items="{gold:due.gold,wood:due.wood}"/>
   <small>{{due.duration===week?'Хранилище заполнено':'Вмещает до 168 часов добычи'}}</small>
   <button :disabled="busy||!(due.gold||due.wood)" @click="execute('collect')">Собрать</button>
  </div>
  <p>Запасы · {{current?.wallet.gold??0}} золота и {{current?.wallet.wood??0}} древесины</p>
  <template v-if="h.level===1">
   <strong>Уровень II</strong>
   <p>{{upgraded.gold}} золота и {{upgraded.wood.toLocaleString('ru')}} древесины в час</p>
   <button :disabled="busy||!!(short.gold||short.wood)" @click="execute('upgrade')">Улучшить за {{price.gold}} золота и {{price.wood}} древесины</button>
   <p v-if="short.gold||short.wood">Не хватает · {{[short.gold?short.gold+' золота':'',short.wood?short.wood+' древесины':''].filter(Boolean).join(', ')}}</p>
   <p class="eta" v-if="wait">До улучшения · {{duration(Math.ceil(wait/1000)*1000)}}</p>
   <small>При улучшении накопленное зачислится по старой ставке.</small>
  </template>
  <HouseStaff :house="h" :party="current?.party" :busy="busy" @change="execute"/>
 </template>
 <p role="status">{{msg||progress.warning.value}}</p>
</section>
</template>
<style scoped>
.dwelling{max-width:400px;margin:auto;text-align:center;color:#ffefcd;padding:6px}
.crest{position:relative;margin:auto;width:104px}
.eta{color:#97ffe1;font-variant-numeric:tabular-nums}
.burst{pointer-events:none;position:absolute;bottom:9%;left:50%;z-index:1}
.burst i{position:absolute;width:4px;height:7px;border-radius:60%;background:#ffefa0;box-shadow:0 0 7px 2px #fc9c27;opacity:0;animation:scatter .68s ease-out both}
.burst .dust{background:#e9c196;box-shadow:none;filter:blur(5px);width:19px;height:15px;animation-duration:.86s}
@keyframes scatter{0%{opacity:0;transform:scale(.2)}15%{opacity:.85}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(130deg) scale(1.65)}}
@media(prefers-reduced-motion:reduce){.burst{display:none}}
.crest img{width:100%;animation:raise .5s ease-out}
.empty{filter:grayscale(1);opacity:.55}.glow{filter:drop-shadow(0 0 12px #f9cb58)}
.chest{border:1px solid #b69362;background:#092733;padding:12px;border-radius:16px}
.chest :deep(.loot){justify-content:center;margin:9px auto}
button{margin:8px auto 2px;width:100%;background:linear-gradient(#f2d48b,#cc9046);color:#302511;font-weight:650}
button:disabled{opacity:.55}small{display:block;letter-spacing:0;font-size:13px;margin:6px}
strong{font:22px Georgia}p{margin:10px auto}
@keyframes raise{from{transform:translateY(12px) scale(.8);opacity:.4}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){.crest img{animation:none}}
</style>
