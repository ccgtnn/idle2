<script setup lang="ts">
defineProps<{boss:boolean,current:boolean,done:boolean,variant?:number}>()
</script>
<template>
 <i class="waystone" aria-hidden="true" :data-icon="variant||(done?1:boss?3:current?5:2)"/>
</template>
<style scoped>
.waystone{position:absolute;top:50%;left:50%;pointer-events:none;width:100%;aspect-ratio:1;translate:-50% -56%;background:url('./trail.webp') 50% 0/300% 200% no-repeat;filter:drop-shadow(0 2px 1px #32180796)}
.waystone[data-icon="1"]{width:113%;background-position:0 0;translate:-53% -91%}
.waystone[data-icon="3"]{width:131%;background-position:100% 0;translate:-46% -82%}
.waystone[data-icon="4"]{width:108%;background-position:0 100%;translate:-55% -79%}
.waystone[data-icon="5"]{width:112%;background-position:50% 100%;translate:-50% -86%}
.waystone[data-icon="6"]{width:118%;background-position:100% 100%;translate:-46% -83%}
.sigil:disabled .waystone{filter:grayscale(.65) brightness(.83) drop-shadow(0 1px 1px #33200888)}
@media(prefers-reduced-motion:no-preference){
 .current .waystone{animation:gleam 3s ease-in-out infinite}
 @keyframes gleam{50%{filter:drop-shadow(0 0 4px #ffba45) brightness(1.15)}}
}
</style>
