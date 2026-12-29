<script setup lang="ts">
import {computed} from 'vue'
import {breeds,breedForIcon,type Breed} from './breed-catalog'
import {iconCell,iconPosition} from './icon-sheet'
const props=defineProps<{n:number,breed?:Breed}>()
const sheet=computed(()=>iconCell(props.n))
const variant=computed(()=>{const id=props.breed??breedForIcon(props.n);return id?breeds[id]:undefined})
const honey=computed(()=>props.n>=104&&props.n<=109)
const syrup=computed(()=>['#e9a633','#9d4b25','#f7ce74'][(props.n-104)%3])
const pos=computed(()=>iconPosition(props.n))
</script>
<template><i :class="[sheet.name,{rareTwins:n===90,'breed-mark':!!variant,'honey-jar':honey&&n<=106,'honey-bake':honey&&n>=107}]" :style="{backgroundPosition:pos,'--crest':variant?.color,'--tone':variant?.tone,'--counter-tone':variant?.counterTone,'--syrup':honey?syrup:undefined}"/></template>

<style>
.breed-mark{position:relative;filter:var(--tone)}.obj i.breed-mark,.obj.drop i.breed-mark{filter:var(--tone) drop-shadow(0 3px 2px #34261050)}.breed-mark::after{content:"";position:absolute;right:20%;bottom:20%;width:15%;height:15%;background:var(--crest);border:1px solid #163c50;outline:1px solid #fff2bd;transform:rotate(45deg);border-radius:20%;box-sizing:border-box;filter:var(--counter-tone)}

/* Jar silhouette is isolated from the atlas; no extra bitmap or animation. */
i.honey-jar{position:relative;background-image:none!important;filter:drop-shadow(0 1px 1px #251b10a0)}
.honey-jar:before{content:"";position:absolute;inset:25% 21% 12%;border:2px solid #663c24;border-radius:25% 25% 30% 30%;background:linear-gradient(110deg,#fff5c9bc 3%,transparent 25% 65%,#5f2e1b70 100%),linear-gradient(#f7efce 0 13%,var(--syrup) 17% 95%,#783d1b 100%);box-shadow:inset 0 -2px 1px #70380e50}
.honey-jar:after{content:"";position:absolute;top:17%;left:22%;right:22%;height:13%;border:1px solid #6f4425;border-radius:22%;background:repeating-linear-gradient(90deg,#d09a42 0 13%,#ebc87a 13% 25%);box-shadow:0 1px 1px #653510}
.honey-bake{position:relative}.honey-bake:after{content:"";position:absolute;right:15%;bottom:15%;width:19%;height:25%;border:1px solid #6f4425;border-radius:50% 50% 50% 10%;transform:rotate(-45deg);background:linear-gradient(#fff0ad,var(--syrup));box-shadow:0 0 0 1px #fff0bc}
</style>
