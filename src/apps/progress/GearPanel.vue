<script setup lang="ts">
import {computed,ref} from 'vue'
import {slots,statNames,tiers,bonus,gearName,roster,worn,levelCap,unlock,nextExtra,primary,type Id,type Gear} from '../../modules/heroes'
import {costText,canPay,improvePrice,promotePrice,reforgePrice,type SmithAction} from './forge'
import {portrait} from './album'
import type {Progress} from './session'
import GearIcon from './GearIcon.vue'
const props=defineProps<{progress:Progress,hero:Id}>()
const game=props.progress.current
const items=computed(()=>game.value?.forge?.items??[])
const slot=ref(0),pick=ref<number>(),message=ref(''),busy=ref(false)
const emit=defineEmits<{busy:[value:boolean]}>()
const current=(n:number)=>worn(items.value,props.hero,n)
const options=computed(()=>items.value.filter(i=>i.slot===slot.value&&(!i.owner||i.owner===props.hero)))
const item=computed(()=>options.value.find(x=>x.id===pick.value)??current(slot.value)??options.value[0])
const delta=computed(()=>{
 const old=current(slot.value)
 if(!item.value)return []
 return bonus(item.value).map((v,i)=>({i,v,d:v-(old?bonus(old)[i]:0)})).filter(x=>x.v||x.d)
})
const label=(x:Gear)=>statNames[primary[x.slot]]+' +'+bonus(x)[primary[x.slot]]/10+'%'
const wallet=computed(()=>game.value?.wallet??{})
const canImprove=computed(()=>item.value&&item.value.level<levelCap(item.value.tier))
const change=(n:number)=>{slot.value=n;pick.value=undefined;message.value=''}
async function act(action:SmithAction){
 if(busy.value)return
 busy.value=true;emit('busy',true)
 try{
  const result=await props.progress.smithing(action)
  message.value=result.title
  if(action.kind==='best')pick.value=undefined
 }catch(e){message.value=(e as Error).message}
 finally{busy.value=false;emit('busy',false)}
}
</script>
<template>
 <div class="gear">
  <div class="paper">
   <img :src="portrait(hero)" :alt="roster[hero].name">
   <button v-for="(name,n) in slots" :key="n" :aria-label="name" :data-active="slot===n" :disabled="busy" @click="change(n)">
    <GearIcon :slot="n" :tier="current(n)?.tier" :class="{empty:!current(n)}"/>
    {{current(n)?'Ур. '+current(n)!.level:name}}
   </button>
  </div>
  <p v-if="!items.length">Снаряжение можно выковать в поселении. Первые 100 руды выдадут в кузнице.</p>
  <template v-else>
   <button :disabled="busy" @click="act({kind:'best',hero})">Автоподбор из свободных вещей</button>
   <p v-if="!options.length">Нет доступных вещей · {{slots[slot]}}</p>
   <div class="options" v-else>
    <button v-for="x in options" :key="x.id" :data-active="item?.id===x.id" :disabled="busy" @click="pick=x.id;message=''">
     <GearIcon :tier="x.tier" :slot="x.slot"/>
     <span>{{gearName(x)}} · №{{x.id}}<small>{{label(x)}}</small></span>
     <b v-if="x.owner">Надето</b>
    </button>
   </div>
   <div v-if="item" class="detail">
    <strong>{{tiers[item.tier]}} · ур. {{item.level}} / {{levelCap(item.tier)}}</strong>
    <div v-for="{i,v,d} in delta" :key="i" class="bonus">{{statNames[i]}} +{{v/10}}%
     <b v-if="!item.owner&&current(slot)&&d" :class="{loss:d<0}">{{d>0?'+':''}}{{d/10}} п.п.</b>
    </div>
    <button class="gold" :disabled="busy" v-if="!item.owner" @click="act({kind:'equip',id:item.id,hero})">{{current(slot)?'Заменить':'Надеть'}}</button>
    <button v-else :disabled="busy" @click="act({kind:'remove',id:item.id})">Снять</button>
    <small>Руда {{wallet.ore??0}} · Золото {{wallet.gold??0}} · Слитки {{wallet.ingot??0}}</small>
    <button v-if="canImprove" :disabled="busy||!canPay(wallet,improvePrice(item))" @click="act({kind:'improve',id:item.id})">
     Улучшить · {{label({...item,level:item.level+1})}}<small>{{costText(improvePrice(item))}}</small>
    </button>
    <template v-else-if="item.tier+1<tiers.length">
     <small v-if="(game?.forge?.level??0)<unlock[item.tier+1]">Для повышения редкости нужна кузница ур. {{unlock[item.tier+1]}}</small>
     <button v-else :disabled="busy||!canPay(wallet,promotePrice(item))" @click="act({kind:'promote',id:item.id})">
      Повысить · {{tiers[item.tier+1]}}<small>{{costText(promotePrice(item))}}</small>
     </button>
    </template>
    <button v-if="item.tier" :disabled="busy||!canPay(wallet,reforgePrice)" @click="act({kind:'reforge',id:item.id})">
     Перековать · {{statNames[nextExtra(slot,item.extra)]}}<small>{{costText(reforgePrice)}}</small>
    </button>
   </div>
  </template>
  <div class="hint" aria-live="polite">{{message}}</div>
 </div>
</template>
<style scoped>
.paper{display:grid;grid-template-columns:24% 1fr 24%;grid-template-rows:1fr 1fr;gap:6px;margin:8px 0 12px}
.paper img{grid-area:1/2/3/3;height:100%;min-height:0;max-height:192px;width:100%;border-radius:10px;object-fit:cover;object-position:50% 12%;border:1px solid #997a4c}
.gear .paper button{padding:4px 0;display:grid;place-items:center;font-size:11px;gap:4px;--size:clamp(38px,12vw,58px)}
.gear button[data-active=true]{border-color:#ffdb84;box-shadow:0 0 9px #ffc14a52;background:#513f35}
.empty{opacity:.45;filter:grayscale(1)}
.gear button{width:100%;font-size:13px;padding:9px 5px}
.gear .options{display:grid;gap:5px;max-height:183px;overflow:auto;margin:10px 0}
.gear .options button{display:flex;align-items:center;gap:7px;text-align:left;--size:34px}
.options span{flex:1}.options b,.bonus b,.hint{color:#91e3bc;font-size:12px}
.gear small{letter-spacing:normal;display:block;color:#bfcee4;font-size:12px;margin-top:3px}
.detail{padding:12px 7px;border-radius:10px;background:#06132882}
.detail button{margin-top:9px}
.detail .gold{background:linear-gradient(#ffe6aa,#d9ad61);color:#2a1b11}
.bonus{display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-top:4px}
.bonus b.loss{color:#ffad97}
.hint{margin:7px 0}
</style>
