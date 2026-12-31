<script setup lang="ts">
import {computed,ref} from 'vue'
import {art} from '../assets'
import {family,resources} from '../catalog'
import {eye,secret} from '../secrets'
import {surgePlan} from '../surge'
import SurgeReserve from '../SurgeReserve.vue'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import ChainShell from './ChainShell.vue'
import {linked,maxSteps,previewChain,runChain,stepFor,type Step} from './rules'
const props=defineProps<{s:Grove,act:Action}>()
const emit=defineEmits<{close:[]}>()
const steps=ref<Step[]>([])
const items=ref(props.s.beds.map(p=>p?family(p.id):0))
const shell=ref<InstanceType<typeof ChainShell>>()
function reset(){
 steps.value=[]
 failed.value=false
 shell.value?.scrollUp()
}
const failed=ref(false)
const forecast=computed(()=>previewChain(props.s,steps.value))
const options=computed(()=>{
 const s=forecast.value?.result??props.s
 const last=steps.value.at(-1)
 return s.beds.flatMap((p,i)=>{
  const form=secret(p?.mutation)
  if(!p||!form)return []
  const item=items.value[i]??family(p.id)
  const plan=surgePlan(s,i,item)
  const order=steps.value.findIndex(step=>step.i===i)
  const link=!!last&&order<0&&linked(s,last.i,i)
  return plan?[{i,item,form,plan,order,link,stored:p.stored,original:props.s.beds[i]!.stored}]:[]
 })
})
function add(i:number,item:number){
 const future=forecast.value?.result
 if(!future||steps.value.length>=maxSteps)return
 const step=stepFor(future,i,item)
 if(step)steps.value.push(step)
 failed.value=false
}
function launch(){
 const draft=steps.value.slice()
 const ok=props.act(()=>runChain(props.s,draft),'Всплески · '+draft.length,'Сад изменился. Проверь цепочку.')
 if(ok)emit('close')
 else failed.value=true
}
</script>
<template>
 <ChainShell ref="shell" :s="s" title="Цепочка всплесков" :steps="steps" :size="maxSteps" @close="emit('close')">
   <p v-if="!steps.length">Добавляй до четырёх растений по порядку. Разные мутации подряд дадут обоим растениям −15 с к восстановлению, если они растут рядом по горизонтали или вертикали на одной поляне.</p>
   <p v-else-if="!forecast||failed" class="alert" role="status">Сад изменился. Отмени последний шаг или очисти цепочку. Урожай не списан.</p>
   <ol v-else-if="steps.length">
    <li v-for="(step,k) in steps" :key="step.i">
     <b>№{{step.i+1}} · {{secret(step.mutation)?.name}}</b>
     <small>{{step.text}}</small>
     <small :class="{bonus:forecast.saved[k]}">Повтор через {{60-forecast.saved[k]}} с · Урожай через {{90-forecast.saved[k]}} с</small>
    </li>
   </ol>
   <div v-for="v in options" :key="v.i" class="plant-row" :class="{chosen:v.order>=0}" :style="{'--tone':v.form.tint}">
    <div class="row-top">
     <img :src="art('mutation',v.form.id)" alt="">
     <div><b>{{v.form.name}} · №{{v.i+1}}</b>
      <small>{{v.plan.name}}</small>
      <small>Порции · {{v.original}}{{forecast&&v.original!==v.stored?' → '+v.stored:''}}</small>
     </div>
     <button class="pick" :aria-label="'Добавить '+v.form.name+' '+(v.i+1)" :disabled="v.order>=0||!v.plan.apply||!forecast||steps.length>=maxSteps" @click="add(v.i,v.item)">
      {{v.order>=0?'✓ '+(v.order+1):'+'}}
     </button>
    </div>
    <template v-if="v.order<0">
     <select v-if="v.form.id===eye" v-model="items[v.i]" :aria-label="'Ресурс Ока '+(v.i+1)">
      <option v-for="(name,j) in resources" :key="j" :value="j">{{name}}</option>
     </select>
     <small>{{v.plan.text}}</small>
     <small v-if="v.plan.reason" class="alert">{{v.plan.reason}}</small>
     <small v-else-if="v.link&&v.plan.apply&&steps.length<maxSteps" class="bonus">Соседство · −15 с обоим растениям</small>
    </template>
    <SurgeReserve :s="s" :i="v.i" :act="act"/>
   </div>
   <small>Настройка запаса сохраняется сразу. Закрытие окна сбрасывает выбор шагов.</small>
  <template #controls>
   <small>{{steps.length?'Будет потрачено порций · '+steps.length*2:'Цена одного всплеска · 2 порции своего растения'}}</small>
   <div>
    <button class="secondary" :disabled="!steps.length" aria-label="Отменить шаг" @click="steps.pop();failed=false">Назад</button>
    <button class="secondary" :disabled="!steps.length" @click="reset">Очистить</button>
    <button class="primary" :disabled="!steps.length||!forecast||failed" aria-label="Запустить цепочку" @click="launch">Запустить</button>
   </div>
  </template>
 </ChainShell>
</template>
<style scoped>
.plant-row{border:1px solid #bcb78b4d;border-radius:14px;background:radial-gradient(ellipse 46% 83px at left top,color-mix(in srgb,var(--tone) 17%,transparent),transparent),#102521ba;padding:9px 11px 4px;margin-bottom:8px}
.plant-row.chosen{border-color:var(--tone)}
.row-top{display:flex;align-items:center;gap:9px;margin-bottom:5px}
.row-top img{width:20%;height:62px;object-fit:contain}
.row-top b{font:17px Georgia,serif;color:var(--tone)}
.pick{margin-left:auto;border:1px solid #ffdfa999;background:#ffe098;color:#253e31;border-radius:13px;font-size:20px;width:43px;flex:none;padding:0;min-height:43px}
.pick:disabled{background:#31453d;color:#fde8c5}
.chosen .pick:disabled{opacity:1;font-size:14px}
select{width:100%;background:#18211f;color:#ffe4a9;padding:8px;border-radius:9px;border:1px solid #eadaba69;margin:4px 0}
@media(max-width:365px){.row-top b{font-size:15px}}
</style>
