<script setup lang="ts">
import GearPages,{pageSize} from './GearPages.vue'
import GearIcon from './GearIcon.vue'
import {gearName,roster,tiers,bonus,statNames,gearSets,type Gear} from '../../modules/heroes'
import {ref,computed} from 'vue'
import {catalog,details,grades,groups,owned,icon,type Item,type Wallet} from '../../modules/inventory/wallet'
import {compact} from './resources'
const props=defineProps<{wallet:Wallet,focus?:Item,gear?:Gear[]}>()
const emit=defineEmits<{history:[id:Item],use:[id:Item]}>()
const group=ref(0)
const expanded=ref(false),page=ref(0)
function toggle(event:Event){
 expanded.value=(event.target as HTMLDetailsElement).open
 if(!expanded.value)page.value=0
}
const selected=ref<Item|undefined>(props.focus)
function filterBy(index:number){
 group.value=index
 selected.value=undefined
 if(index){expanded.value=false;page.value=0}
}
const items=computed(()=>owned(props.wallet,group.value))
const item=computed(()=>selected.value??items.value[0])
const colors=['#adc2c3','#6bd698','#74c5ff','#d69bff','#ffd67a']
const tint=(id:Item)=>({'--tint':colors[details[id][1]]})
</script>
<template>
 <div class="filters">
  <button v-for="(title,i) in groups" :key="title" :aria-pressed="i===group" @click="filterBy(i)">{{title}}</button>
 </div>
 <section class="bag" v-if="items.length">
  <button v-for="id of items" :key="id" :style="tint(id)" :data-item="id" :aria-pressed="item===id"
   :aria-label="catalog[id][0]+' '+wallet[id]" @click="selected=id">
   <i :style="icon(id)"/><b>{{compact(wallet[id]!)}}</b>
  </button>
 </section>
 <p v-else-if="!item" class="blank gilt">{{group?'В этой категории пока пусто.':'Здесь появятся награды Pip-Boy и добыча главного дома.'}}</p>
 <section v-if="item" class="detail gilt" :style="tint(item)">
  <div class="identity">
   <i :style="icon(item)"/>
   <div><small>{{grades[details[item][1]]}}</small>
    <h3>{{catalog[item][0]}}</h3>
    <strong>В наличии · {{(wallet[item]??0).toLocaleString('ru-RU')}}</strong>
   </div>
  </div>
  <p>{{details[item][2]}}</p>
  <small>Источник · {{details[item][3]}}</small>
  <button v-if="['chest_ssr','chest_sr','ticket_gold','ticket_normal'].includes(item)" @click="emit('use',item)">К алтарю ›</button>
  <button @click="emit('history',item)">История предмета ›</button>
 </section>
 <details v-if="gear?.length&&!group" class="equipment" @toggle="toggle">
  <summary>Экипировка · {{gear.length}}</summary>
  <template v-if="expanded">
   <GearPages :page="page" :total="gear.length" label="Экипировка в инвентаре" @turn="page=$event"/>
   <div v-for="x in gear.slice(page*pageSize,(page+1)*pageSize)" :key="x.id">
    <GearIcon :slot="x.slot" :tier="x.tier" :set="x.set"/>
    <span>{{gearName(x)}} · №{{x.id}}<small>{{tiers[x.tier]}}{{x.set?' · '+gearSets[x.set].name:''}} · {{x.owner?roster[x.owner].name:'Свободно'}}</small>
     <small v-for="(v,i) in bonus(x)" v-show="v" :key="i">{{statNames[i]}} +{{v/10}}%</small>
    </span>
   </div>
  </template>
 </details>
</template>
<style scoped>
.equipment{padding:12px 0;text-align:left}
.equipment summary{cursor:pointer;color:#ffdb98;padding:10px}
.equipment div{display:flex;gap:11px;align-items:center;border-top:1px solid #b5c6df35;padding:10px}
.equipment small{display:block;color:#bfd3d9}
small{letter-spacing:0;font-size:12px}
.filters{display:flex;gap:3px;margin-bottom:20px}
.filters button{padding:2px;flex:auto;font-size:clamp(11px,3.2vw,14px)}
.bag{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(6px,2vw,11px);padding:0 2px 5px}
.bag button,.detail i{border:2px solid var(--tint);border-radius:9px;background:radial-gradient(ellipse at 50% 55%,color-mix(in srgb,var(--tint) 46%,#071d26),#071620);position:relative;aspect-ratio:1;min-width:0;padding:0;box-shadow:0 3px 5px #03131e99}
.bag [aria-pressed=true]{outline:2px solid #fff1a8;outline-offset:2px;box-shadow:0 0 16px #ffc85795}
i{display:block;background-size:500% 500%}
.bag i{position:absolute;inset:1px 3px 5px}
.bag b{position:absolute;bottom:0;right:0;font-size:clamp(11px,3.3vw,14px);line-height:1.25;color:white;padding:2px 4px 0 7px;border-radius:10px 0 7px;background:linear-gradient(130deg,#04202d99,#021626)}
.detail{margin:20px 0 4px}
.identity{display:grid;grid-template-columns:26% 1fr;gap:14px;align-items:center;overflow-wrap:anywhere}
.identity h3{color:#ffe4a2;font: bold 20px system-ui;margin:3px 0}
.identity small{color:var(--tint)}
strong{font-size:14px}
.detail p,.blank{font-size:15px;line-height:1.4;color:#f5ecd8;margin:14px 0 6px}
.blank{padding:24px;text-align:center}
.detail>small{color:#bdcde1}
.detail button{display:block;width:100%;margin-top:14px;color:#ffe5a2}
</style>
