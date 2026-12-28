<script setup lang="ts">
import {computed,onUnmounted,ref} from 'vue'
import {equipped,action,cap,maxStars,starColor,starLabel,stats,type Id} from '../../modules/heroes'
import {catalog,icon,type Item} from '../../modules/inventory/wallet'
import {preview,quantities,type Quantity} from './training'
import type {Progress} from './session'
import type {Game} from './settle'

const props=defineProps<{hero:Id,game:Game,progress:Progress}>()
const emit=defineEmits<{busy:[value:boolean]}>()
const gear=computed(()=>equipped(props.game.forge?.items,props.hero))
const unit=computed(()=>props.game.party!.book[props.hero]!)
const quantity=ref<Quantity>(1)
const busy=ref(false),cooling=ref(false),message=ref(''),error=ref('')
let unlock:ReturnType<typeof setTimeout>|undefined
onUnmounted(()=>clearTimeout(unlock))
const step=computed(()=>preview(props.hero,unit.value,props.game.maxReachedChapter,props.game.wallet,quantity.value))
const future=computed(()=>step.value?.kind==='level'?stats(props.hero,step.value.next,gear.value):undefined)
const price=computed(()=>Object.entries(step.value?.cost??{}).map(([key,n])=>{
 const id=key as Item,have=props.game.wallet[id]??0
 return {id,n,have,missing:Math.max(0,n-have)}
}))
const short=computed(()=>price.value.some(x=>x.missing))
function choose(n:Quantity){
 quantity.value=n
 message.value=error.value=''
}
async function improve(){
 if(busy.value||cooling.value||!step.value||short.value)return
 busy.value=true
 emit('busy',true)
 message.value=error.value=''
 try{
  const r=await props.progress.improve(props.hero,step.value.kind==='break'?1:quantity.value)
  cooling.value=true
  unlock=setTimeout(()=>{cooling.value=false},400)
  if(r.kind==='break')quantity.value=1
  message.value=r.kind==='level'?'Получен уровень '+r.to:'Прорыв выполнен · доступен уровень '+(r.to+1)
 }catch(e){error.value=e instanceof Error?e.message:'Не удалось сохранить развитие'}
 finally{busy.value=false;emit('busy',false)}
}
</script>
<template>
 <div class="upgrade">
  <strong><span :style="{color:starColor(unit.stars)}">{{starLabel(unit.stars)}}</span> · Ур. {{unit.level}} / {{cap(unit)===Infinity?'∞':cap(unit)}}</strong>
  <dl>
   <div v-for="(n,i) in stats(hero,unit,gear)" :key="i">
    <dt>{{['Здоровье','Атака','Защита','Скорость атаки'][i]}}</dt>
    <dd>{{n.toLocaleString('ru')}} <small v-if="gear?.[i]" style="color:#88e4bc">+{{gear[i]/10}}%</small> <em v-if="future && future[i] !== n">→ {{future[i].toLocaleString('ru')}}</em></dd>
   </div>
  </dl>
  <template v-if="step">
   <div v-if="step.kind==='level'" class="quantities" role="group" aria-label="Сколько уровней повысить">
    <button v-for="n in quantities" :key="n" :disabled="busy" :aria-pressed="quantity===n" @click="choose(n)">{{n==='max'?'Макс':'×'+n}}</button>
   </div>
   <h4 v-if="step.kind==='level'">Уровень {{unit.level}} → {{step.next.level}}<span v-if="action(step.next)==='break'"> · до прорыва</span><span v-if="action(step.next)==='limit'"> · предел</span></h4>
   <h4 v-else>Прорыв для дальнейшего роста</h4>
   <div v-for="c of price" :key="c.id" class="price">
    <i :style="icon(c.id)"/><span>{{c.id==='xp'?'Опыт':catalog[c.id][0]}}</span>
    <strong>{{c.n.toLocaleString('ru')}}</strong>
    <small :class="{missing:c.missing}">{{c.missing?'Не хватает '+c.missing.toLocaleString('ru'):'Останется '+(c.have-c.n).toLocaleString('ru')}}</small>
   </div>
   <button class="raise" :disabled="busy||cooling||short" @click="improve">{{step.kind==='break'?'Совершить прорыв':quantity===1?'Повысить уровень':'Повысить до ур. '+step.next.level}}</button>
  </template>
  <strong v-else>{{unit.stars===maxStars(hero)?'Максимальный уровень':'Для роста нужна ещё одна звезда'}}</strong>
  <p v-if="message" role="status">{{message}}</p>
  <p v-if="error" role="alert">{{error}}</p>
 </div>
</template>
<style scoped>
.upgrade{text-align:center;overflow-wrap:anywhere}
dl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0;background:#0c192cad;padding:9px;border-radius:10px}
dt{font-size:13px;color:#bbccdf}
dd{margin:0;color:#fff6da;font-weight:700}
em,[role=status]{font-style:normal;color:#91ebc8}
.quantities{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.upgrade button{min-height:44px;color:#ffe8af;border:1px solid #786345;background:#162f43;border-radius:11px;padding:4px}
.quantities button[aria-pressed=true]{background:linear-gradient(#ffe7a0,#c29650);color:#281b0f;font-weight:bold}
h4{margin:10px 0 6px;color:#ffdf9b}
.price{display:grid;grid-template-columns:26px auto 1fr;align-items:center;text-align:left;gap:0 7px;margin:5px 0}
.price i{width:26px;aspect-ratio:1;background-size:500% 500%;grid-row:span 2}
.price strong{text-align:right}
.price small{grid-column:2/-1;color:#b9cbdd;letter-spacing:normal;font-size:12px}
.price small.missing,[role=alert]{color:#ffb29f}
.upgrade button.raise:enabled{background:linear-gradient(#ffe5a6,#d9a755);color:#201c27;font-weight:bold}
.raise{margin:6px 0;width:100%}
.raise:disabled{opacity:.6}
p{margin:5px 0;font-size:14px}
</style>
