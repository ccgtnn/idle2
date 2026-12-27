<script setup lang="ts">
import type {Farm} from './index'
import {sec,pos} from './layout'
import Icon from './Icon.vue'
defineProps<{s:Farm}>()
</script>
<template>
<div v-for="g in s.grass" :key="g.id" class="obj sprout" :style="pos(g.x,g.y,18)"><Icon :n="72"/></div>
<div v-for="w in s.wheat" :key="w.id" class="obj crop" :style="pos(w.x,w.y,13)"><Icon :n="22" :style="{animationDuration:w.grow/10+'s'}"/><small>{{sec(w.ready-s.tick)}}</small></div>
</template>
