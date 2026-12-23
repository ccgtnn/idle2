<script setup lang="ts">
import * as art from './art'
import {poses} from './status'
defineProps<{state:keyof typeof poses}>()
</script>

<template>
 <figure>
  <span aria-hidden="true" :style="{backgroundImage:'url('+art[state]+')'}"></span>
  <img :src="art[state]" :alt="poses[state]" :data-pose="state">
 </figure>
</template>

<style scoped>
figure{
 margin:0;position:relative;height:100%;width:100%;min-height:0;
 display:grid;place-items:center;mix-blend-mode:screen;
 --bar:linear-gradient(var(--ink) 0 0);
 background:var(--bar) 5% 34%,var(--bar) 95% 34%,var(--bar) 5% 73%,var(--bar) 95% 73%;
 background-size:12% 3%;background-repeat:no-repeat;
}
img,span{position:absolute;width:72%;height:88%;object-fit:contain;mix-blend-mode:screen}
span{background:center / contain no-repeat;filter:blur(6px);opacity:.28;animation:halo 3.8s ease-in-out infinite alternate}
@keyframes halo{from{opacity:.16}to{opacity:.52}}
@media(prefers-reduced-motion:reduce){span{animation:none}}
figure::before,figure::after{
 content:"";position:absolute;width:13%;height:clamp(2px,.48dvh,5px);
 background:var(--ink);box-shadow:0 0 5px #78ff8180;
}
figure::before{top:1%}
figure::after{bottom:1%}
</style>
