<script setup lang="ts">
import {computed} from 'vue'
import {icon,catalog,type Wallet,type Item} from '../../modules/inventory/wallet'
const props=defineProps<{items:Wallet,labels?:boolean}>()
const ids=computed(()=>Object.keys(props.items) as Item[])
</script>
<template>
 <div class="loot" :class="{labels}">
  <div v-for="id in ids" :key="id" :data-item="id" :aria-label="catalog[id][0]+' '+items[id]">
   <i :style="icon(id)" :class="{epic:catalog[id][2]===3}"></i>
   <span v-if="labels">{{catalog[id][0]}}</span>
   <b>{{labels?'':'+'}}{{items[id]?.toLocaleString('ru-RU')}}</b>
  </div>
 </div>
</template>
<style scoped>
.loot{display:flex;gap:5px 9px;flex-wrap:wrap;justify-content:center;font-size:13px;font-variant-numeric:tabular-nums}
.loot div{display:flex;gap:4px;align-items:center;color:#ffedba}
.loot i{display:block;flex:none;width:26px;height:26px;border-radius:7px;background-size:500% 500%;box-shadow:0 0 0 1px #dab87b80}
i.epic{filter:sepia(.85) hue-rotate(219deg) saturate(3);border:1px solid gold}
.labels{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.labels div{padding:6px;background:#ffffff09;border-radius:10px;display:grid;grid-template-columns:auto 1fr;gap:1px 8px}
.labels i{width:36px;height:36px;grid-row:span 2}
.labels span{font-size:11px;color:#c3e2db}
.labels b{font-size:15px;overflow-wrap:anywhere}
</style>
