<script setup lang="ts">
import {walking} from './art'
</script>

<template>
 <figure aria-hidden="true">
  <img :src="walking" alt="">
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
img{position:absolute;width:72%;height:88%;object-fit:contain}
figure::before,figure::after{
 content:"";position:absolute;width:13%;height:clamp(2px,.48dvh,5px);
 background:var(--ink);box-shadow:0 0 5px #78ff8180;
}
figure::before{top:1%}
figure::after{bottom:1%}
</style>
