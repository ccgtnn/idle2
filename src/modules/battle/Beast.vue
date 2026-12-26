<script setup lang="ts">
defineProps<{id:number}>()
</script>
<template>
  <svg viewBox="0 0 100 100" class="beast" :class="'b'+id" aria-hidden="true">
    <path fill="var(--edge)" d="M-3 91 6 48 23 63 50 31 77 63 94 48l9 43-53 24Z"/>
    <path fill="#171831" d="M-3 101 10 60 23 70 50 37 77 70 90 60l13 41Z"/>
    <g v-if="id===72">
      <path fill="#f491cf" d="M29 34Q16 10 50 2 85 13 71 34Q100 17 99 53L78 75H22L1 53Q0 15 29 34"/>
      <path fill="#93216d" d="M8 46 22 34 50 37 78 34 92 46 73 61H27Z"/>
      <path fill="#ffdeb6" d="M38 22 50 8 62 22 50 29Z"/>
    </g>
    <path v-else-if="id===73" fill="var(--edge)" d="M11 64V26L30 8H70L89 26V64L77 42V28L66 16H34L23 28V42Z"/>
    <path v-else fill="var(--edge)" d="M33 49Q4 35 9 2L27 23 50 32 73 23 91 2Q96 35 67 49"/>
    <path fill="#090f22" stroke="var(--edge)" stroke-width="2" d="M50 24 82 39 72 70 50 92 28 70 18 39Z"/>
    <path fill="var(--plate)" d="M50 21 80 38 76 50 57 43 50 65 43 43 24 50 20 38Z"/>
    <path fill="var(--edge)" d="M50 20 56 35 50 55 44 35ZM23 52 32 66 46 74 50 91 32 77ZM77 52 68 66 54 74 50 91 68 77Z"/>
    <path v-if="id===74" fill="#ffdf83" d="M29 33 26 9 41 24 50 0 59 24 74 9 71 33 50 26Z"/>
    <path v-if="id===71" fill="#bdeaff" d="M50 5 58 32 50 50 42 32ZM36 68 50 75 64 68 50 96Z"/>
    <path v-if="id===70" fill="#ffe3ba" d="M33 34 50 12 67 34 50 43Z"/>
    <path v-if="id===73" fill="#affeff" d="M45 21H55V29H63V39H55V47H45V39H37V29H45Z"/>
    <path fill="#fff5cb" style="filter:drop-shadow(0 0 4px #ff3400)" d="M28 50 46 56 40 61 33 59ZM72 50 54 56 60 61 67 59Z"/>
  </svg>
</template>
<style scoped>
.beast{--edge:#ffb15b;--plate:#ae472a;background:radial-gradient(#ff7b4e,#451831 75%)}
.b71{--edge:#8bdefd;--plate:#435fad;background:radial-gradient(#71b8e0,#18214d)}
.b72{--edge:#ff9dbb;--plate:#871653;background:radial-gradient(#fb8eff,#3a1358)}
.b73{--edge:#73e6cc;--plate:#327b86;background:radial-gradient(#83efe6,#18294d)}
.b74{--edge:#ffcc65;--plate:#b23335;background:radial-gradient(#ff4600,#3e1228)}
</style>
