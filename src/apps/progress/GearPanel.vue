<script setup lang="ts">
import {computed,ref} from 'vue'
import {slots,statNames,tiers,bonus,gearName,roster,worn,levelCap,unlock,nextExtra,primary,type Id,type Gear} from '../../modules/heroes'
import {costText,canPay,improvePrice,promotePrice,reforgePrice,type SmithAction} from './forge'
import {icon,catalog} from '../../modules/inventory/wallet'
import HeroStats from './HeroStats.vue'
import {portrait} from './album'
import type {Progress} from './session'
import GearIcon from './GearIcon.vue'
const props=defineProps<{progress:Progress,hero:Id}>()
const game=props.progress.current
const items=computed(()=>game.value?.forge?.items??[])
const resources=['ore','gold','ingot'] as const
const slot=defineModel<number>('slot',{required:true})
const pick=ref<number>(),message=ref(''),busy=ref(false)
const emit=defineEmits<{busy:[value:boolean],forge:[]}>()
const current=(n:number)=>worn(items.value,props.hero,n)
const inSlot=computed(()=>items.value.filter(i=>i.slot===slot.value))
const options=computed(()=>inSlot.value.filter(i=>!i.owner||i.owner===props.hero)
 .sort((a,b)=>bonus(b)[primary[b.slot]]-bonus(a)[primary[a.slot]]||a.id-b.id))
const others=computed(()=>inSlot.value.filter(i=>i.owner&&i.owner!==props.hero))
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
  if(action.kind==='best'){
   pick.value=undefined
   if(!current(slot.value))slot.value=items.value.find(x=>x.owner===props.hero)?.slot??slot.value
  }
 }catch(e){message.value=(e as Error).message}
 finally{busy.value=false;emit('busy',false)}
}
</script>
<template>
 <div class="gear">
  <div class="resources">
   <span v-for="id in resources" :key="id" :title="catalog[id][0]" :aria-label="catalog[id][0]+' '+(wallet[id]??0)">
    <i :style="icon(id)"/>{{(wallet[id]??0).toLocaleString('ru')}}
   </span>
  </div>
  <div class="paper">
   <div class="portrait">
    <img :src="portrait(hero)" :alt="roster[hero].name">
    <strong>Ур. {{game?.party?.book[hero]?.level}}</strong>
   </div>
   <button v-for="(name,n) in slots" :key="n" :aria-label="name" :aria-pressed="slot===n" :disabled="busy" @click="change(n)">
    <GearIcon :slot="n" :tier="current(n)?.tier" :class="{empty:!current(n)}"/>
    <b v-if="current(n)">Ур. {{current(n)!.level}}</b>
    <span>{{name}}</span>
   </button>
  </div>
  <HeroStats v-if="game" :hero="hero" :game="game"/>
  <template v-if="items.length">
   <button class="auto" :disabled="busy||!items.some(x=>!x.owner)" @click="act({kind:'best',hero})">Автоподбор из свободных вещей</button>
   <div class="hint" aria-live="polite">{{message}}</div>
   <h3>{{slots[slot]}} <small>Свободно · {{options.filter(x=>!x.owner).length}}</small></h3>

   <div v-if="options.length" class="options" :key="slot">
    <button v-for="x in options" :key="x.id" :aria-pressed="item?.id===x.id" :disabled="busy" @click="pick=x.id;message=''">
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
   <div v-if="others.length" class="others">
    <small v-for="x of others" :key="x.id">{{gearName(x)}} · №{{x.id}} · {{roster[x.owner!].name}}</small>
   </div>
  </template>
  <p v-if="!options.length" class="empty-state">{{others.length?'Все вещи этого типа уже надеты.':'В этом слоте пока нет вещей.'}}<template v-if="!game?.forge"> При открытии кузницы ты получишь 100 руды.</template></p>
  <button class="forge-link" :disabled="busy" @click="emit('forge')">В кузницу · {{slots[slot]}} ›</button>
 </div>
</template>
<style scoped>
.resources,.resources span,h3{display:flex;justify-content:space-between;align-items:center;gap:5px}
.resources{justify-content:space-evenly;flex-wrap:wrap;font-size:13px;font-weight:650;font-variant-numeric:tabular-nums}
.resources i{width:23px;height:23px;background-size:500% 500%}
.paper{display:grid;grid-template-columns:25% 1fr 25%;grid-template-rows:1fr 1fr;gap:8px;margin:11px 0}
.portrait{grid-area:1/2/3/3;position:relative;border-radius:14px;border:1px solid var(--accent);overflow:hidden}
.portrait img{position:absolute;inset:0;height:100%;width:100%;object-fit:cover;object-position:50% 16%}
.portrait strong{position:absolute;inset:auto 0 0;background:linear-gradient(transparent,#031026ef 85%);padding:28px 0 7px;text-align:center;font-size:14px}
.gear .paper button{position:relative;padding:6px 1px;display:grid;place-items:center;font-size:12px;gap:5px;--size:clamp(40px,13vw,62px);letter-spacing:normal}
.gear .paper b{position:absolute;top:3px;right:3px;padding:2px 5px;font-size:11px;background:#081326e8;border-radius:6px;color:#a1efc4}
.gear button[aria-pressed=true]{border-color:#ffdb84;box-shadow:0 0 9px #ffc14a52,inset 0 0 0 1px #ffd27e78;background:linear-gradient(#514333,#352a26)}
.empty{opacity:.48;filter:grayscale(1)}
.gear button{width:100%;font-size:14px;padding:8px 5px}
.gear .auto{background:linear-gradient(#38547a,#223852);border-color:#819fc4;color:#e0edff;font-weight:650}
.gear .options{display:grid;gap:5px;max-height:172px;overflow:auto;margin:8px 0;scrollbar-width:thin}
.gear .options button{display:flex;align-items:center;gap:8px;text-align:left;--size:36px;padding:7px}
.gear h3{margin:14px 0 6px;font:700 19px Georgia,serif}
.gear small{letter-spacing:normal;display:block;color:#bfcee4;font:12px system-ui;margin-top:3px}
.options span{flex:1}.options b,.bonus b,.hint{color:#91e3bc;font-size:12px}
.detail{padding:12px;border:1px solid #52627d;border-radius:12px;background:#061328a8}
.detail button{margin-top:9px}
.detail .gold{background:linear-gradient(#ffe6aa,#d9ad61);color:#2a1b11}
.bonus{display:flex;justify-content:space-between;align-items:center;font-size:14px;margin-top:4px}
.bonus b.loss{color:#ffad97}
.hint:not(:empty),.others,.empty-state{text-align:center;margin:10px 0}
.empty-state{color:#c3d6ee;font-size:14px;padding:6px}
.gear button.forge-link{margin-top:10px}
</style>
