<script setup lang="ts">
defineProps<{max?:number,hp:number,motion:boolean}>()
</script>
<template>
 <span class="life" role="meter" aria-label="Здоровье героини" aria-valuemin="0" :aria-valuemax="max??100" :aria-valuenow="hp"
  :class="{warn:hp<=50,critical:hp<=25,smooth:motion}">
  <svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C10 19 1 13 1 7C1 1 8 -1 12 5C16 -1 23 1 23 7C23 13 14 19 12 21Z" fill="currentColor" stroke="#fff1ca"/><path d="M4 8Q4 4 8 5" fill="none" stroke="white" stroke-width="1.6" stroke-linecap="round"/></svg>
  <span class="track"><span class="fill" :style="{width:hp*100/(max??100)+'%'}"></span></span>
 </span>
</template>
<style scoped>
.life{display:flex;align-items:center;gap:6px;width:100%;color:#39eb9d;--light:#c1ffdc;--shade:#079666}
.warn{color:#ffb631;--light:#fff3a2;--shade:#cc680e}
.critical{color:#ff464e;--light:#ffb092;--shade:#b90f3e}
svg{width:19px;height:18px;filter:drop-shadow(0 0 3px currentColor)}
.track{display:block;flex:1;height:14px;border:1px solid #bd955f;border-radius:12px;overflow:hidden;background:#302039;box-shadow:inset 0 2px 4px #000a}
.fill{display:block;height:100%;border-radius:inherit;background:linear-gradient(var(--light),currentColor 37%,var(--shade))}
.critical .track{border-color:currentColor;box-shadow:0 0 9px #ff304a88,inset 0 2px 4px #000a}
@media(prefers-reduced-motion:no-preference){.smooth .fill{transition:width .22s ease-out}}
</style>
