<script setup lang="ts">
import {products} from './catalog'
import {arm,baitPrice,catchTap,predator} from './traps'
import type {Farm} from './farm-state'
import {sec,pos,moving} from './layout'
import Icon from './Icon.vue'
defineProps<{s:Farm,session:number,canvas:boolean}>()
const emit=defineEmits<{pickup:[id?:number],feedback:[text:string,hz?:number]}>()
</script>
<template>

<button v-for="d in s.drops" v-memo="[session,canvas,d.id, Math.min(6,Math.ceil((d.expires-s.tick)/10))]" :key="session+':'+d.id" class="obj drop" :aria-label="products[d.item][0]" :style="pos(d.x,d.y,17)" :data-drop="d.id" @click="!$event.detail&&emit('pickup',d.id)"><Icon v-if="!canvas" :n="d.item==='egg'?70:products[d.item][2]"/><small v-if="d.expires-s.tick<=50">{{sec(d.expires-s.tick)}}</small></button>
<button v-if="s.enemy" class="obj enemy" :class="[s.enemy.kind,{held:s.enemy.blockedX!=null}]" :style="moving(predator(s)!.x,55,s.enemy.kind==='bear'?26:22)" aria-label="Поймать зверя" @click="emit('feedback',catchTap(s),250)"><span v-if="!canvas" class="raider"><span :key="s.enemy.hp" :class="{flinch:s.enemy.hp<(s.enemy.kind==='fox'?2:4)}"><i class="stride" :class="s.enemy.kind"/></span></span><small>×{{s.enemy.hp}} · {{sec(s.enemy.end-s.tick)}}</small></button>
<button class="obj trap" aria-label="Поставить ловушку" :disabled="s.armed||!!s.enemy" :style="pos(88,69,19)" @click="emit('feedback',arm(s))">
 <Icon :n="s.armed?42:41"/><small>{{s.armed?'Готова':'Ловушка · '+baitPrice}}</small>
</button>
<button v-if="s.cage" class="obj cage" aria-label="Забрать клетку" :style="pos(s.cage.x,s.cage.y,21)" @click="emit('pickup')">
 <Icon v-if="!canvas" :n="products[s.cage.kind][2]"/><small>{{sec(s.cage.end-s.tick)}}</small>
</button>
</template>
<style>
.canvas-field .obj.drop{animation:none}
</style>
