<script setup lang="ts">
import {starLabel} from '../../modules/heroes'
import {computed,ref} from 'vue'
import {family,limit,odds,heroes,featured,pool,type Hero} from '../../modules/summon'
import {catalog,icon} from '../../modules/inventory/wallet'
import * as art from '../../modules/summon/art'
import {portrait} from './album'
import {payment,type Source,type Recruitment} from './recruit'
import type {Progress} from './session'
const props=defineProps<{progress:Progress,initial:Source}>()
const emit=defineEmits<{select:[hero:Hero],busy:[v:boolean]}>()
const source=ref(props.initial),result=ref<Recruitment>(),error=ref(''),busy=ref(false),confirm=ref(0)
const game=props.progress.current
const kind=computed(()=>payment(source.value))
const stock=computed(()=>game.value?.wallet[kind.value]??0)
const chest=computed(()=>source.value==='chest_sr'||source.value==='chest_ssr')
const pity=computed(()=>{
 const s=source.value
 return s==='chest_sr'||s==='chest_ssr'?0:game.value?.party?.cursor[family(s)]??0
})
const focus=ref<typeof featured[number]>(featured.find(id=>id===props.initial)??'cel')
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
function chance(id:Hero){
 const s=source.value
 return odds(id,s==='chest_ssr'?'chest':s,pity.value)
}
function selectFeatured(event:Event){
 const id=featured.find(h=>h===(event.target as HTMLSelectElement).value)
 if(id){focus.value=id;change(id)}
}
function change(s:Source){
 source.value=s
 error.value=''
 result.value=undefined
 confirm.value=0
}
async function spend(n:number){
 if(busy.value||stock.value<n)return
 if((chest.value||n>1)&&confirm.value!==n){confirm.value=n;return}
 busy.value=true
 emit('busy',true)
 confirm.value=0
 error.value=''
 try{result.value=await props.progress.summon(source.value,n)}
 catch(e){error.value=e instanceof Error?e.message:'Не удалось сохранить призыв'}
 finally{busy.value=false;emit('busy',false)}
}
</script>
<template>
 <section class="altar">
  <template v-if="result">
   <h3 role="status">Получено · {{result.count}}</h3>
   <div class="drops" :class="{solo:result.count===1}">
    <button v-for="(h,i) in result.results" :key="i" @click="emit('select',h.id)">
     <img :src="portrait(h.id)" alt="">
     <strong>{{pool[h.id].rank}} · {{pool[h.id].name}}</strong>
     <span>{{h.fresh?'Новая · 1★':h.shard?'+1 осколок':'Копия → '+starLabel(h.stars)}}</span>
     <b v-if="h.forced">Гарант</b>
    </button>
   </div>
   <button class="wide" @click="result=undefined">Вернуться к алтарю</button>
  </template>
  <template v-else>
   <div class="choices">
    <button v-for="choice in choices" :key="choice.id" :disabled="busy" :aria-pressed="source===choice.id" @click="change(choice.id)">{{choice.label}}</button>
   </div>
   <select v-if="source===focus"  :value="focus" :disabled="busy" aria-label="Избранная SSR" @change="selectFeatured">
    <option v-for="id in featured" :key="id" :value="id">{{pool[id].name}} · {{pool[id].faction}}</option>
   </select>
   <div class="altar-art" :style="{backgroundImage:'linear-gradient(transparent 48%,#061326 100%),url('+art.altar+')'}">
    <div v-if="source!=='cel'" class="veil">
     <i v-if="chest" :style="icon(kind)"/>
     <img v-else v-for="id in (source==='normal'?['cel','tiger'] as const:[focus])" :key="id" :src="portrait(id)" alt="">
    </div>
    <h3>{{headline}}</h3>
   </div>
   <div class="gilt">
    <div class="stock"><i :style="icon(kind)"/>{{catalog[kind][0]}} · {{stock}}</div>
    <p v-if="chest">Одна героиня {{source==='chest_sr'?'SR':'SSR'}}. Гарант призыва сохранится.</p>
    <template v-else>
     <p>До гарантированной SSR · <strong>{{limit-pity}}</strong></p>
     <div class="meter"><div :style="{width:pity/limit*100+'%'}"/></div>
     <small v-if="source!=='normal'">Среди SSR у избранной шанс 75%. При смене избранной гарант сохраняется.</small>
    </template>
    <div class="actions" v-if="!confirm">
     <button v-for="n of [1,10]" :key="n" :disabled="busy||stock<n" @click="spend(n)">{{chest?'Открыть':'Призвать'}} ×{{n}}</button>
    </div>
    <template v-else>
     <p>Списать «{{catalog[kind][0]}}» ×{{confirm}}?</p>
     <div class="actions"><button @click="confirm=0">Отмена</button><button @click="spend(confirm)">Подтвердить</button></div>
    </template>
    <p role="alert" v-if="error">{{error}}</p>
    <small v-if="!stock">Можно получить в розыгрышах Pip-Boy за сон, тренировку или дело.</small>
    <details><summary>Шансы следующего {{chest?'открытия':'призыва'}}</summary>
     <div class="chance" v-for="id of heroes.filter(h=>chance(h)>0)" :key="id">{{pool[id].rank}} · {{pool[id].name}}<strong>{{chance(id).toLocaleString('ru',{maximumFractionDigits:5})}}%</strong></div>
    </details>
   </div>
  </template>
 </section>
</template>
<style scoped>
.altar{text-align:center}
.choices,.actions,.drops{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.altar select{box-sizing:border-box;width:100%;padding:10px;border:1px solid #af965f;border-radius:9px;background:#12243b;color:#ffe6ab;margin-top:9px;font-size:15px}
.choices button{grid-column:span 3;padding:3px;font-size:13px}
.choices button:nth-child(n+4),.actions button,.drops button{grid-column:span 3}
.altar-art{position:relative;isolation:isolate;display:flex;align-items:end;justify-content:center;height:clamp(130px,26dvh,245px);margin:12px 0 18px;border:1px solid #ccac69;border-radius:16px;background-size:cover;background-position:center 33%;overflow:hidden}
.veil{display:flex;position:absolute;inset:0;gap:12px;align-items:center;justify-content:center;z-index:-1;background:#0a17289c;backdrop-filter:blur(7px);padding-bottom:26px}
.veil img,.drops img{object-fit:cover;object-position:50% 0}
.veil img,.veil i{height:76%;aspect-ratio:1;border-radius:14px}
i{display:inline-block;width:29px;aspect-ratio:1;background-size:500% 500%}
.veil i{width:auto}
h3{margin:0 auto 10px;font:bold 20px Georgia;color:#fff1c0;text-shadow:0 2px 5px black}
.stock{display:flex;align-items:center;justify-content:center;gap:6px;color:#ffe3a2;font-weight:bold}
.meter{height:7px;background:#081423;border-radius:9px;margin:7px auto;overflow:hidden}
.meter div{height:100%;background:linear-gradient(90deg,#907052,#ffe1a0)}
small{display:block;letter-spacing:0;font-size:13px;line-height:1.35;color:#c1d4e6}
p{margin:6px 0;color:#f5edd8}
.actions{margin:10px 0}
.actions button{font-size:14px;padding:3px;font-weight:bold}
.actions button:enabled{background:linear-gradient(#ffe2a3,#cb9550);color:#231729}
button:disabled{opacity:.53}
summary{cursor:pointer;color:#ffda8e;padding:13px 0 4px;font-size:14px}
.chance{display:flex;justify-content:space-between;margin:7px 0;font-size:14px}
.drops img{display:block;width:64px;aspect-ratio:1;margin:0 auto 5px;border-radius:10px}
.drops button{display:grid;place-items:center;gap:4px;font-size:13px;padding:9px 2px}
.solo button{grid-column:1/-1;padding:26px;font-size:18px}
.solo img{width:min(65%,176px);box-shadow:0 0 26px #efc26247;margin-bottom:13px}
.wide{width:100%;margin-top:14px}
</style>
