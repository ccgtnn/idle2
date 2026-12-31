<script setup lang="ts">
import {computed} from 'vue'
import {teamEffect,grades} from '../formula'
import {sideEffect,type Sample} from './catalog'
const props=defineProps<{sample:Sample}>()
const side=computed(()=>sideEffect(props.sample))
</script>
<template>
 <span :class="grades[sample.grade].power>0?'gain':'loss'">{{teamEffect(sample.id,sample.grade)}}</span><span v-if="side" :class="side.power>0?'gain':'loss'"> · {{side.stat}} {{side.power>0?'+':'−'}}{{Math.abs(side.power)}}%</span>
</template>
<style scoped>
.gain{color:#b1edaa}
.loss{color:#ffb69e}
</style>
