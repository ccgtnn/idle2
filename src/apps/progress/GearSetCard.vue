<script setup lang="ts">
import {computed} from 'vue'
import {gearSets,setEffect,type GearSet} from '../../modules/heroes'
const props=defineProps<{id:GearSet,count?:number}>()
const set=computed(()=>gearSets[props.id])
</script>
<template>
 <section class="set-card" :style="{'--set-color':set.color}">
  <div class="set-head">
   <i class="crest" aria-hidden="true">{{set.mark}}</i>
   <strong>{{set.name}}</strong>
   <span v-if="count!==undefined" class="pieces" :aria-label="'Предметов комплекта: '+count+' из 4'">
    <i v-for="n in 4" :key="n" :class="{filled:n<=count}"/>{{count}}/4
   </span>
  </div>
  <div class="effects">
   <div :class="{active:count!==undefined&&count>=2}"><b>2</b>{{setEffect(set.two)}}<span v-if="count!==undefined&&count>=2" aria-label="Активно">✓</span></div>
   <div :class="{active:count===4}"><b>4</b>{{setEffect(set.four)}}<span v-if="count===4" aria-label="Активно">✓</span></div>
  </div>
 </section>
</template>
<style scoped>
.set-card{min-width:0;text-align:left;padding:9px 11px;border:1px solid color-mix(in srgb,var(--set-color) 46%,#304055);border-radius:9px;background:radial-gradient(ellipse at top left,color-mix(in srgb,var(--set-color) 13%,#17263d),#0d192c 75%);box-shadow:inset 0 0 0 2px #071323a0}
.set-head{display:flex;align-items:center;gap:7px;color:var(--set-color);font:600 15px Georgia,serif}
.crest{width:22px;aspect-ratio:1;display:grid;place-items:center;flex:none;font:600 15px system-ui;border:1px solid var(--set-color);border-radius:6px;background:#0a182b;box-shadow:inset 0 0 8px color-mix(in srgb,var(--set-color) 20%,transparent)}
.pieces{display:flex;margin-left:auto;align-items:center;gap:3px;font:600 11px system-ui;color:#d5e2f2;white-space:nowrap}
.pieces i{width:8px;height:8px;rotate:45deg;border:1px solid var(--set-color);background:#081527;margin-right:2px}
.pieces .filled{background:var(--set-color);box-shadow:0 0 5px color-mix(in srgb,var(--set-color) 65%,transparent)}
.effects{display:grid;gap:4px;margin-top:7px;text-align:left;font:12px system-ui;color:#afbdd0}
.effects>div{display:flex;align-items:center;gap:7px}
.effects b{display:grid;place-items:center;flex:none;width:18px;height:18px;border:1px solid #7e95aa65;border-radius:4px;color:#ceddeb;font-size:11px}
.effects .active{color:var(--set-color);font-weight:650}
.effects .active b{border-color:var(--set-color);color:var(--set-color)}
.effects span{margin-left:auto}
</style>
