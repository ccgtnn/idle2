<script setup lang="ts">
import Crest from './Crest.vue'
import {ref,computed} from 'vue'
import {balance,branches,points,path,threshold,talents,costs,spent,quote,type Edit} from './tree'
import type {Profile} from './progress'
const props=defineProps<{profile:Profile,game:boolean,warning:string}>()
const emit=defineEmits<{back:[],edit:[e:Edit]}>()
const branch=ref(0),reset=ref<number|null>(null)
const total=computed(()=>points(props.profile.build,branch.value))
const available=computed(()=>balance(props.profile))
const fee=computed(()=>!props.game?0:reset.value===-1?300:100)
const overlap=computed(()=>{
 if(total.value<threshold)return ''
 if(branch.value===3)return 'Второе дыхание заменяет Искру жизни. Второго воскрешения не будет.'
 if(branch.value===5)return 'Избранник судьбы уже даёт вторую карту. Щедрость не добавляет третью.'
 return ''
})
const colors=['#ffa68f','#8ce4ef','#ccb2ff','#86eab8','#ffd485','#f4a9da']
function apply(index:number,clear=false){
 emit('edit',{kind:'tree',index,reset:clear,fee:clear?fee.value:0,expected:quote(props.profile)})
 reset.value=null
}
</script>
<template>
<div class="tree" :style="{'--tint':colors[branch]}">
 <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="oldGold" x2="30%" y2="100%"><stop stop-color="#fff5c4"/><stop offset=".24" stop-color="#b57938"/><stop offset=".48" stop-color="#fff1a9"/><stop offset=".76" stop-color="#a66530"/><stop offset="1" stop-color="#ffe1a0"/></linearGradient>
 </defs></svg>
 <div :inert="reset!==null">
 <div class="bar"><button @click="emit('back')">‹ Карта</button><h1>Древо глубин</h1><b>♦ {{profile.crystals}}</b></div>
 <div class="flourish" aria-hidden="true"></div>
 <div class="bank" aria-live="polite">Свободно <strong>{{available}}</strong> опыта · Вложено {{spent(profile.build)}}</div>
 <div class="tabs"><button v-for="(name,i) in branches" :key="name" :style="{'--tab':colors[i]}" :aria-pressed="branch===i" @click="branch=i">{{name}} <span>{{points(profile.build,i)}}</span></button></div>
 <div class="gift" :class="{awake:total>=threshold}">
  <Crest badge :branch="branch" :cell="branch" :rank="total>=threshold?10:0"/>
  <div><strong>✦ {{talents[branch][0]}}</strong><b>{{total>=threshold?'Активно':total+' / '+threshold}}</b>
 <progress :max="threshold" :value="total"/>{{talents[branch][1]}}</div></div>
 <div class="nodes">
  <button v-for="([key,name,value,unit],i) in path(branch)" :key="key" class="skill" :aria-label="name+', уровень '+(profile.build?.[key]??0)+', '+(costs[profile.build?.[key]??0]??'максимум')+' опыта'" :class="{known:profile.build?.[key],maxed:profile.build?.[key]===10}" :disabled="(profile.build?.[key]??0)>=10||available<costs[profile.build?.[key]??0]" @click="apply(branch*6+i)">
   <Crest :key="key+'-'+(profile.build?.[key]??0)" :branch="branch" :cell="i" :rank="profile.build?.[key]??0"/><strong>{{name}}</strong>
   <div>+{{value}}{{unit}}</div>
   <b>{{(profile.build?.[key]??0)>=10?'Максимум':'＋ '+costs[profile.build?.[key]??0]+' опыта'}}</b>
  </button>
 </div>
 <p v-if="overlap" role="status">{{overlap}}</p>
 <p v-if="warning">{{warning}}</p>
 <div class="actions"><button :disabled="!total" @click="reset=branch">Сброс ветки · {{game?'100 ♦':'бесплатно'}}</button><button :disabled="!spent(profile.build)" @click="reset=-1">Сброс всего · {{game?'300 ♦':'бесплатно'}}</button></div>
 <p>На карточках указан бонус за один уровень. Нажми на навык для улучшения. Талант открывается за {{threshold}} уровней в ветке. Опыт дают за каждый пройденный этаж, за босса — втрое больше. Первое прохождение добавляет ещё одну базовую награду.</p>
 </div>
 <aside v-if="reset!==null" role="dialog" aria-modal="true"><div>
  <h2>{{reset===-1?'Сбросить всё дерево?':'Сбросить ветку «'+branches[reset]+'»?'}}</h2>
  <p>Вернётся {{spent(profile.build,reset)}} опыта. {{fee?'Спишется '+fee+' ♦.':'Бесплатно в лаборатории.'}}</p>
  <button :disabled="profile.crystals<fee" @click="apply(reset,true)">{{profile.crystals<fee?'Не хватает кристаллов':'Подтвердить сброс'}}</button>
  <button @click="reset=null">Отмена</button>
 </div></aside>
</div>
</template>
<style scoped>
.tree{--atlas:url('../../../art/dungeon/tree/interface.webp?inline');position:absolute;inset:0;z-index:8;overflow:auto;background:#090f19 url('../../../art/dungeon/tree/roots.webp?inline') center/100% 100% no-repeat;color:#ede5dc;font:13px system-ui;text-align:center;padding:clamp(12px,3.5dvh,36px) 3.6% 26px;scrollbar-width:thin}
.bar,.actions{display:flex;align-items:center;justify-content:space-between;gap:5px}
.bar h1{font:700 clamp(18px,5.4vw,26px) Georgia;color:#fff0c5;letter-spacing:.3px;text-shadow:0 2px 5px #000}
.bar b,.bank strong{color:#ffdc85;font:700 15px system-ui}
.flourish{height:10px;margin:1px auto;width:83%;background:var(--atlas) 50.0000% 92.1212% / 178.0870% 3033.3333% no-repeat;mix-blend-mode:screen}
.bank{padding:1px 0 8px;font-size:12px;text-shadow:0 1px 2px #000}
button{font:600 13px system-ui;padding:7px 5px;min-height:34px;border:0;border-radius:6px;color:#eed6ad;background:var(--atlas) 10.3562% 56.7388% / 384.9624% 837.4233% no-repeat;box-shadow:none;text-shadow:0 1px 2px #000}
.bar button{background:var(--atlas) 89.1688% 78.6885% / 445.2174% 941.3793% no-repeat;border-radius:30px;padding-inline:10px}
.tabs,.nodes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.tabs span{font:11px system-ui;color:#ccbec2}
.tabs button{color:var(--tab);font-weight:700}
.tabs [aria-pressed=true],aside button:first-of-type:not(:disabled){background:var(--atlas) 50.0000% 56.7027% / 379.2593% 832.3171% no-repeat;filter:drop-shadow(0 0 4px #ffad564f);color:#ffdfa4}
.gift{margin:9px 0;padding:8px 6%;display:grid;grid-template-columns:64px minmax(0,1fr);gap:9px;align-items:center;text-align:left;font-size:12px;line-height:1.25;background:var(--atlas) 17.2757% 79.5608% / 178.8646% 754.1436% no-repeat;border-radius:8px}
.gift strong{font:700 14px Georgia;color:#ffe0a2}.gift b{float:right;color:var(--tint);font-size:11px}.gift.awake{border-color:#ffedab;box-shadow:0 0 12px #ffcb6144,inset 0 0 15px #d88a2733}
progress{display:block;width:100%;accent-color:var(--tint);height:6px;margin:4px 0}
.nodes{gap:7px 5px;margin:10px 0}
.skill{padding:9px 5px 8px;min-width:0;background:var(--atlas) 89.4804% 23.6417% / 435.7447% 199.5614% no-repeat;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;position:relative;border-radius:6px}
.skill.known{filter:drop-shadow(0 0 3px color-mix(in srgb,var(--tint) 42%,transparent))}.skill.known strong{color:var(--tint)}
.skill.maxed{border-color:#ffe6a2;box-shadow:inset 0 0 14px #ffac352b}
.skill strong{color:#fff0d3;font:700 13px/1.08 Georgia;display:grid;place-items:center;min-height:31px;margin:7px 0 2px;width:100%;overflow-wrap:normal}
.skill div{font:11.5px/1.12 system-ui;color:#d5d2e0;min-height:27px;margin-bottom:4px}
.skill b{margin-top:auto;font:600 12px system-ui;display:block;width:100%;padding:4px 0;border-top:1px solid #f6c89163;color:#ffe4a8;background:linear-gradient(90deg,transparent,#a5783438,transparent)}
.skill:disabled b,.actions button:disabled{color:#afa6b2}.maxed:disabled b{color:#ffde75}
.actions button{flex:1;font-size:12px;padding-inline:8px}.actions button:disabled{opacity:.72}p{font-size:12px;line-height:1.45;color:#c6c7db}
aside{position:fixed;z-index:20}aside>div{max-width:340px}
@media(max-height:680px){.gift{margin:6px 0}.tree{padding-top:7px}.skill strong{font-size:12px}.nodes{margin:6px 0}.skill div{font-size:11px}.skill b{font-size:11px}}
@media(max-width:340px){.skill strong{font-size:11px}.tabs button{font-size:12px}.gift strong{font-size:13px}.bar b{font-size:12px}}
</style>
