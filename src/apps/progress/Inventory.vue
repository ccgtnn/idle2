<script setup lang="ts">
import {ref,computed} from 'vue'
import {catalog,details,grades,groups,owned,icon,type Item,type Wallet} from '../../modules/inventory/wallet'
import {compact} from './resources'
const props=defineProps<{wallet:Wallet,focus?:Item}>()
const emit=defineEmits<{history:[id:Item]}>()
const group=ref(0)
const selected=ref<Item|undefined>(props.focus)
const items=computed(()=>owned(props.wallet,group.value))
const item=computed(()=>selected.value??items.value[0])
const colors=['#adc2c3','#6bd698','#74c5ff','#d69bff','#ffd67a']
const tint=(id:Item)=>({'--tint':colors[details[id][1]]})
</script>
<template>
 <div class="filters">
  <button v-for="(title,i) in groups" :key="title" :aria-pressed="i===group" @click="group=i;selected=undefined">{{title}}</button>
 </div>
 <section class="bag" v-if="items.length">
  <button v-for="id of items" :key="id" :style="tint(id)" :data-item="id" :aria-pressed="item===id"
   :aria-label="catalog[id][0]+' '+wallet[id]" @click="selected=id">
   <i :style="icon(id)"/><b>{{compact(wallet[id]!)}}</b>
  </button>
 </section>
 <p v-else-if="!item" class="blank">{{group?'В этой категории пока пусто.':'Здесь появятся награды Pip-Boy и добыча главного дома.'}}</p>
 <section v-if="item" class="detail" :style="tint(item)">
  <div class="identity">
   <i :style="icon(item)"/>
   <div><small>{{grades[details[item][1]]}}</small>
    <h3>{{catalog[item][0]}}</h3>
    <strong>В наличии · {{(wallet[item]??0).toLocaleString('ru-RU')}}</strong>
   </div>
  </div>
  <p>{{details[item][2]}}</p>
  <small>Источник · {{details[item][3]}}</small>
  <button @click="emit('history',item)">История предмета ›</button>
 </section>
</template>
<style scoped>
small{letter-spacing:0;font-size:12px}
.filters{display:flex;gap:3px;margin-bottom:16px}
.filters button{padding:2px;flex:auto;font-size:clamp(11px,3.2vw,14px)}
.bag{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(6px,2vw,11px);padding:0 2px 5px}
.bag button,.detail i{border:2px solid var(--tint);border-radius:10px;background:radial-gradient(ellipse at 50% 55%,color-mix(in srgb,var(--tint) 46%,#071d26),#071620);position:relative;aspect-ratio:1;min-width:0;padding:0;box-shadow:0 3px 5px #03131e99}
.bag [aria-pressed=true]{outline:2px solid #fff1a8;outline-offset:2px;box-shadow:0 0 16px #ffc85795}
i{display:block;background-size:500% 500%}
.bag i{position:absolute;inset:1px 3px 5px}
.bag b{position:absolute;bottom:0;right:0;font-size:clamp(11px,3.3vw,14px);line-height:1.25;color:white;padding:2px 4px 0 7px;border-radius:10px 0 7px;background:linear-gradient(130deg,#04202d99,#021626)}
.detail{margin:16px 0 4px;border:1px solid #b29962;background:linear-gradient(145deg,#213e48,#0b232e);border-radius:15px;padding:13px;box-shadow:inset 0 0 0 3px #152a31}
.identity{display:grid;grid-template-columns:26% 1fr;gap:14px;align-items:center;overflow-wrap:anywhere}
.identity h3{color:#ffe4a2;font: bold 21px Georgia;margin:3px 0}
.identity small{color:var(--tint)}
strong{font-size:14px}
.detail p,.blank{font-size:15px;line-height:1.4;color:#f5ecd8;margin:14px 0 6px}
.blank{padding:24px;text-align:center}
.detail>small{color:#a3cecc}
.detail button{display:block;width:100%;margin-top:14px;color:#ffe5a2}
</style>
