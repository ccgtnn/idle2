<script setup lang="ts">
import {computed} from 'vue'
const props=defineProps<{n:number}>()
const pos=computed(()=>{
 const n=props.n>=25?props.n-25:props.n>=16?props.n-16:props.n,k=props.n>=16&&props.n<25?3:4
 return (n%k)*100/(k-1)+'% '+Math.floor(n/k)*100/(k-1)+'%'
})
</script>
<template><i :class="{extra:n>=16&&n<25,herd:n>=25}" :style="{backgroundPosition:pos}"/></template>
