<script setup lang="ts">
import {computed,ref} from 'vue'
import {collectionProgress,type CollectionId} from './collections'
import {products} from './catalog'
import type {Farm} from './farm-state'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm,focus?:CollectionId}>()
const selected=ref<CollectionId|null>(p.focus??null),entries=computed(()=>collectionProgress(p.s))
const total=computed(()=>entries.value.filter(e=>e.done).length)
const active=computed(()=>entries.value.find(e=>e.id===selected.value))
</script>
<template>
<div class="collection-book">
 <div v-if="!active" class="collection-summary"><b>Альбом Фелларии</b><span>{{total}} / {{entries.length}} завершено</span></div>
 <template v-if="active">
  <button class="collection-back" @click="selected=null">← Все коллекции</button>
  <div class="collection-detail"><Icon :n="active.icon"/><div><h3>{{active.name}}</h3><span :class="{complete:active.done}">{{active.done?'Коллекция собрана':'В процессе'}}</span></div></div>
  <div v-for="row in active.rows" :key="row.metric+row.item" class="collection-goal">
   <Icon :n="products[row.item][2]"/><div><b>{{row.label}}</b><progress :value="row.current" :max="row.target"/></div><strong>{{row.current}}/{{row.target}}</strong>
  </div>
  <p class="collection-prize">{{active.done?'Открыто':'Награда'}} · {{active.unlock}}</p>
  <p class="collection-foot">Считаются все реальные сборы, работы и завершённые доставки. Продавать или расходовать товары можно.</p>
 </template>
 <div v-else class="collection-list">
  <button v-for="e in entries" :key="e.id" :data-collection="e.id" :class="{complete:e.done}" @click="selected=e.id">
   <Icon :n="e.icon"/><span><b>{{e.name}}</b><span>{{e.done?'Открыто: ':'Награда: '}}{{e.unlock}}</span></span>
   <strong>{{e.done?'✓':e.rows.filter(r=>r.current>=r.target).length+'/'+e.rows.length}}</strong>
  </button>
 </div>
</div>
</template>
<style>
.collection-book{display:grid;gap:7px;min-height:0;overflow:auto;overscroll-behavior:contain}.collection-summary{display:flex;gap:4px;justify-content:space-between;align-items:center;font-size:12px;color:#ffe1a0}.collection-summary span{color:#c9e6d3;font-size:11px}.collection-list{display:grid;gap:5px}.collection-list button,.collection-goal,.collection-detail{display:flex;align-items:center;text-align:left;gap:7px}.collection-list button{min-height:48px;padding:5px 7px}.collection-list button>i,.collection-goal>i,.collection-detail>i{width:36px;flex:none}.collection-list button>span,.collection-goal>div,.collection-detail>div{flex:1;min-width:0}.collection-list button span span,.collection-detail span{display:block;font-size:10px;line-height:1.3;color:#c5e5d4;font-weight:500}.collection-list button strong{color:#e4d59e;font-size:13px}.collection-list button.complete{border-color:#9ce08a;background:linear-gradient(#386546,#194334)}.collection-list button.complete strong,.collection-detail .complete{color:#a3ed9c}.collection-detail{padding:8px;background:#073d3c;border-radius:8px}.collection-detail h3{font-size:15px;margin:0 0 3px;color:#ffe3a4}.collection-back{text-align:left;color:#ffe2a5}.collection-goal{background:#0b4140;padding:6px;border-radius:8px;font-size:12px}.collection-goal b{font-size:11px;display:block;margin-bottom:3px}.collection-goal progress{display:block;width:100%;height:6px;accent-color:#b6d671}.collection-goal strong{font-size:12px;color:#ffe2a5;white-space:nowrap}.collection-prize{font-size:12px;color:#ffe3a5;background:#2a4f3b;padding:7px;border-radius:7px}.collection-foot{color:#c7e4d4;font-size:11px}
</style>
