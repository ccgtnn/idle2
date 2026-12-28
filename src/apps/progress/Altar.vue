<script setup lang="ts">
import {computed,ref,nextTick,onDeactivated,onUnmounted} from 'vue'
import {family,limit,odds,heroes,featured,pool,chances,type Hero} from '../../modules/summon'
import {catalog,icon} from '../../modules/inventory/wallet'
import {altar} from '../../modules/summon/art'
import {portrait} from './album'
import {payment,type Source,type Recruitment} from './recruit'
import type {Progress} from './session'
import FeaturedPicker from './FeaturedPicker.vue'
import SummonReveal from './SummonReveal.vue'
import {createSummonAudio,readSummonSound,writeSummonSound} from './summon-audio'

const props=defineProps<{progress:Progress}>()
const source=defineModel<Source>('source',{required:true})
const focus=defineModel<typeof featured[number]>('focus',{required:true})
const emit=defineEmits<{select:[hero:Hero],busy:[v:boolean],top:[]}>()
const result=ref<Recruitment>(),error=ref(''),busy=ref(false),confirm=ref(0)
const audio=createSummonAudio(),sound=ref(readSummonSound())
function toggleSound(){sound.value=!sound.value;writeSummonSound(sound.value);if(sound.value)audio.prepare();else audio.stop()}
onUnmounted(()=>audio.dispose())
const game=props.progress.current
const kind=computed(()=>payment(source.value))
const stock=computed(()=>game.value?.wallet[kind.value]??0)
const chest=computed(()=>source.value==='chest_sr'||source.value==='chest_ssr')
const chosen=computed(()=>source.value===focus.value)
const pity=computed(()=>{
 const s=source.value
 return s==='chest_sr'||s==='chest_ssr'?0:game.value?.party?.cursor[family(s)]??0
})
const choices=computed(()=>[
 {id:'normal',label:'Обычный'},{id:focus.value,label:'Избранный'},
 {id:'chest_sr',label:'Сундук SR'},{id:'chest_ssr',label:'Сундук SSR'}
] as const)
const headline=computed(()=>{
 const s=source.value
 if(s==='normal')return 'Обычный призыв'
 if(s==='chest_sr'||s==='chest_ssr')return s==='chest_sr'?'Сундук SR':'Сундук SSR'
 return 'Избранная · '+pool[s].name
})
const rates=computed(()=>pity.value===limit-1?{SSR:100,SR:0,R:0}:chances)
const percent=(n:number)=>n.toLocaleString('ru',{maximumFractionDigits:5})+'%'
const chancesOpen=ref(false)
function chance(id:Hero){
 const s=source.value
 return odds(id,s==='chest_ssr'?'chest':s,pity.value)
}
const list=computed(()=>heroes.map(id=>({id,value:chance(id)})).filter(h=>h.value>0)
 .sort((a,b)=>Number(b.id===source.value)-Number(a.id===source.value)))
function change(s:Source){
 if(busy.value)return
 source.value=s
 if(s!=='normal'&&s!=='chest_sr'&&s!=='chest_ssr')focus.value=s
 error.value=''
 result.value=undefined
 confirm.value=0
 chancesOpen.value=false
 emit('top')
}
onDeactivated(()=>{confirm.value=0;chancesOpen.value=false;audio.stop()})
const prompt=ref<HTMLButtonElement>()
async function spend(n:number){
 if(result.value||busy.value||stock.value<n)return
 if((chest.value||n>1)&&confirm.value!==n){
  confirm.value=n
  await nextTick()
  prompt.value?.focus({preventScroll:true})
  prompt.value?.scrollIntoView({block:'nearest'})
  return
 }
 if(sound.value)audio.prepare()
 busy.value=true
 emit('busy',true)
 confirm.value=0
 error.value=''
 try{
  result.value=await props.progress.summon(source.value,n)
  emit('top')
 }catch(e){error.value=e instanceof Error?e.message:'Не удалось сохранить призыв'}
 finally{busy.value=false;emit('busy',false)}
}
</script>
<template>
 <section class="altar">
  <SummonReveal v-if="result" :receipt="result" :audio="sound?audio:undefined" @select="emit('select',$event)" @back="change(source)"/>
  <template v-else>
   <div class="choices" role="group" aria-label="Вид призыва">
    <button v-for="choice in choices" :key="choice.label" :disabled="busy" :aria-pressed="source===choice.id" :aria-label="choice.label" @click="change(choice.id)">
     <i :style="icon(payment(choice.id))" aria-hidden="true"/>
     {{choice.label}}
    </button>
   </div>
   <div class="altar-art" :class="{featured:chosen,treasure:chest}" :style="{backgroundImage:'url('+altar+')'}">
    <div v-if="chosen" class="veil" :key="focus"><img :src="portrait(focus)" alt=""></div>
    <div v-if="chest" class="relic" :key="kind" :class="{purple:source==='chest_sr'}">
     <div class="orbit"/><i :style="icon(kind)"/>
    </div>
    <div class="motes" aria-hidden="true"><em v-for="k in 18" :key="k" :style="{'--k':k,left:(k*37%99)+'%',top:(k*61%90)+'%'}"/></div>
    <div class="caption" :key="source">
     <h3>{{headline}}</h3>
     <small v-if="chosen">{{pool[focus].faction}} · {{pool[focus].role}}</small>
    </div>
    <FeaturedPicker v-if="chosen&&!busy" :book="game?.party?.book" :selected="focus" @choose="change"/>
   </div>
   <div class="gilt">
    <div class="stock"><i :style="icon(kind)"/><b>{{catalog[kind][0]}} · {{stock}}</b>
     <button class="sound" type="button" aria-label="Звук призыва" :aria-pressed="sound" @click="toggleSound">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
       <path d="M3 9h4l5-4v14l-5-4H3z"/>
       <path v-if="sound" d="M16 8q4 4 0 8m3-11q7 7 0 14"/>
       <path v-else d="m16 9 6 6m0-6-6 6"/>
      </svg>
     </button>
    </div>
    <p v-if="chest">В каждом сундуке героиня {{source==='chest_sr'?'SR':'SSR'}}. Счётчик гаранта сохранится.</p>
    <template v-else>
     <div class="guarantee"><span>Гарант SSR</span><strong>{{limit-pity===1?'Следующий призыв':'Осталось '+(limit-pity)}}</strong></div>
     <progress :value="pity" :max="limit" aria-label="Прогресс до SSR"/>
     <p v-if="chosen" class="boost">{{pool[focus].name}} · {{percent(chance(focus))}} за призыв<br>{{chances.featured}}% среди SSR. Смена цели сохраняет гарант.</p>
    </template>
    <template v-if="confirm">
     <p class="bill">{{headline}} ×{{confirm}}<br>Списать «{{catalog[kind][0]}}» ×{{confirm}}? Останется {{stock-confirm}}.</p>
     <div class="actions"><button ref="prompt" @click="confirm=0">Отмена</button><button :disabled="stock<confirm" @click="spend(confirm)">Подтвердить</button></div>
    </template>
    <div class="actions" v-else>
     <button v-for="n of [1,10]" :key="n" :disabled="busy||stock<n" @click="spend(n)">{{chest?'Открыть':'Призвать'}} ×{{n}}</button>
    </div>
    <p role="alert" v-if="error">{{error}}</p>
    <small v-if="!stock">{{kind==='ticket_normal'?'Билеты дают за победы в Походе и дела в Pip-Boy.':'Можно получить в розыгрышах Pip-Boy за сон, тренировку или дело.'}}</small>
    <details :open="chancesOpen" @toggle="chancesOpen=($event.target as HTMLDetailsElement).open">
     <summary>Шансы следующего {{chest?'открытия':'призыва'}}</summary>
     <p v-if="!chest">SSR выпадает не позднее {{limit}}-го призыва. У обычного и избранного баннеров отдельные счётчики. Любая SSR сбрасывает свой счётчик, даже если это копия.</p>
     <div v-if="chancesOpen" class="odds">
      <div class="chance" v-for="{id,value} in list" :key="id" :class="{target:source===id}">{{pool[id].rank}} · {{pool[id].name}}<strong>{{percent(value)}}</strong></div>
     </div>
    </details>
    <div class="rates" v-if="!chest">
     <span v-for="rank in (['SSR','SR','R'] as const)" :class="rank" :key="rank">{{rank}} <b>{{percent(rates[rank])}}</b></span>
    </div>
   </div>
  </template>
 </section>
</template>
<style scoped>
.altar{text-align:center;--edge:#d2b675;--ink:#091529;--cream:#fff1cc}
.choices,.actions,.rates{display:grid;gap:5px;grid-template-columns:repeat(4,minmax(0,1fr))}
.altar .choices button{display:grid;place-items:center;align-content:center;gap:2px;font-size:clamp(10px,2.94vw,13px);line-height:1.32;padding:4px 0 6px;white-space:nowrap}
i{display:block;width:29px;aspect-ratio:1;background-size:500% 500%}
.altar-art{position:relative;isolation:isolate;display:flex;align-items:end;justify-content:center;height:clamp(134px,34dvh,325px);margin:10px 0 17px;border:1px solid var(--edge);border-radius:16px;background-size:cover;background-position:center 30%;overflow:hidden}
.altar-art::after{position:absolute;content:'';inset:0;background:linear-gradient(transparent 42%,#030e2094 77%,#030e20);border-radius:inherit;box-shadow:inset 0 0 26px #030c205c;pointer-events:none}
.caption{padding:14px 5px;z-index:1;text-shadow:0 1px 5px #000}
.caption h3{margin:0;font:bold clamp(20px,5.7vw,26px)/1.23 Georgia;color:var(--cream)}
.caption small{margin-top:4px;color:#ffdfab}
.featured{justify-content:start}
.featured .caption{padding:12px;text-align:left;margin-right:124px}
.featured h3{font-size:19px}
.veil,.relic,.motes{position:absolute;inset:0;pointer-events:none}
.veil img{width:100%;height:100%;object-fit:cover;object-position:50% 15%}
.relic{display:grid;place-items:center;padding-bottom:42px;background:radial-gradient(circle at 50% 44%,#ba8137,#1b2534eb 50%,#081527);--light:#fbd679}
.relic.purple{background:radial-gradient(circle at 50% 44%,#8a65bd,#1b203ceb 50%,#081527);--light:#dec2ff}
.relic>*{grid-area:1/1}
.relic i{height:64%;width:auto;filter:drop-shadow(0 6px 9px #190c28)}
.orbit{height:79%;aspect-ratio:1;background:var(--dial) center/cover;border-radius:50%;outline:1px dashed var(--light);outline-offset:4px}
.motes em{position:absolute;width:3px;height:3px;opacity:.8;border-radius:100%;background:#fff5bd;box-shadow:0 0 4px #ffe3a3,0 0 9px #fcd973}
.motes em:nth-child(3n){background:white;box-shadow:0 0 6px #46edff,0 0 8px #3785e4}
.altar .gilt{padding:16px 14px 12px}
.stock,.guarantee,.chance{display:flex;align-items:center;justify-content:space-between;gap:5px}
.stock{justify-content:center;color:#ffe3a2;font-size:16px}
.stock .sound{display:grid;place-items:center;flex:none;margin-left:auto;width:34px;height:34px;padding:6px;border-color:#c1a56a77;background:#0b172bcc;color:#ffdf9b}
.stock .sound[aria-pressed=false]{color:#9eaac0}
.sound svg{width:20px;height:20px}
.guarantee{margin-top:8px;font-size:14px;color:#e7ebff}
.guarantee strong{color:#ffdf95}
progress{display:block;appearance:none;width:100%;height:7px;border:none;border-radius:7px;overflow:hidden;background:#081423;margin:6px auto}
progress::-webkit-progress-bar{background:#081423}
progress::-webkit-progress-value{background:linear-gradient(90deg,#be8446,#ffe1a0);border-radius:7px}
progress::-moz-progress-bar{background:#ffe1a0}
small,p{display:block;font-size:13px;line-height:1.4;letter-spacing:0;color:#c5d4ef}
p{margin:8px 0;color:#eff1fc}
.bill{margin:8px 0;font-size:14px;color:#ffe0a4}
.actions{margin:13px 0 7px;grid-template-columns:1fr 1fr;gap:9px}
.altar .actions button{padding:4px 0;font-weight:bold;font-size:clamp(13px,3.65vw,16px);min-height:48px}
.altar .actions button:last-child:enabled{background:linear-gradient(#fff0be,#dfac58);border:1px solid #ffdc8b;color:#271729;box-shadow:inset 0 0 0 2px #97633075,0 3px 13px #f9cf6b20}
button:disabled{opacity:.58}
summary{cursor:pointer;color:#ffda8e;padding:11px 0 9px;font-size:14px}
.chance{padding:6px;border-top:1px solid #c5d4ef22;color:#dae4f8;font-size:14px}
.target{color:#ffdb83}
.rates{grid-template-columns:repeat(3,1fr);border-top:1px solid #acacbf42;padding:9px 0 2px;font-size:13px}
.SSR{color:#ffdb87}.SR{color:#d6aaff}.R{color:#85d9ff}
@media(max-height:690px){
 .altar-art{height:25dvh;margin:7px 0 13px}
 .altar .gilt{padding:12px 10px 9px}
 .actions{margin:8px 0 3px}
 .guarantee{margin-top:2px}
 .choices i{width:23px}
 .featured h3{font-size:16px}
 .featured .caption{margin-right:115px}
}
@media(prefers-reduced-motion:no-preference){
 .veil,.caption{animation:appear .42s ease-out}
 .relic i{animation:drift 3.4s ease-in-out infinite alternate}
 .orbit{animation:turn 42s linear infinite}
 .motes em{animation:float 5s calc(-.41s * var(--k)) ease-in-out infinite}
}
@keyframes float{0%{opacity:0;transform:translate(0,22px)}50%{opacity:1}95%,100%{opacity:0;transform:translate(11px,-34px)}}
@keyframes turn{to{transform:rotate(360deg)}}
@keyframes drift{to{transform:translateY(-7px)}}
@keyframes appear{from{opacity:.65;transform:translateY(5px)}}
</style>
