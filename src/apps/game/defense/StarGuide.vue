<script setup lang="ts">
import {ref} from 'vue'
import Stars from './Stars.vue'
const open=ref(false)
</script>
<template>
 <button class="guide" @click="open=true">★ Шкала</button>
 <Teleport to="body">
  <div v-if="open" class="mask" @click.self="open=false">
   <article role="dialog" aria-label="Шкала уровней">
    <h2>Уровни защитниц</h2>
    <p>В пробе поставь арбалетчицу, нажми на неё и выбери «Золото до ×8». В основной игре предел зависит от звёздности.</p>
    <section><div v-for="level in 18" :key="level"><span>{{level}}</span><Stars :level="level"/></div></section>
    <button @click="open=false">Закрыть</button>
   </article>
  </div>
 </Teleport>
</template>
<style scoped>
button.guide,.panel button.guide,.journey button.guide{font:600 14px system-ui;padding:5px 9px;color:#ffde83}
.mask{position:fixed;inset:0;background:#070d17b8;display:grid;place-items:center;z-index:9999;color:#ffe5a5;font:15px system-ui}
article{container-type:inline-size;width:min(90vw,420px);max-height:92dvh;overflow:auto;background:linear-gradient(#1d363e,#101e2a);border:1px solid #eab66c;border-radius:20px;text-align:center}
h2{font:24px Georgia;margin:18px 0 8px}
p{margin:0 20px 14px;color:#c7d9d9;font-size:13px}
section{display:grid;grid-auto-flow:column;grid-template-rows:repeat(9,1fr);gap:1px 10px;margin:0 12px}
section>div{padding:6px 0;display:flex;align-items:center;justify-content:space-around;background:#09172188;border-radius:5px}
section span{width:20%;color:#e5d9b8}
section .stars{width:70%;zoom:1.35}
article button{background:#26594b;border-radius:10px;border:1px solid #b5a06a;color:white;font:16px system-ui;padding:9px 34px;margin:14px}
</style>
