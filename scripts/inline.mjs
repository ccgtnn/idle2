import vue from '@vitejs/plugin-vue'
import {build} from 'vite'
import fs from 'node:fs'
for(const [entry,file] of [['farm.html','Fellaria-Farm.html'],['battle.html','Idle-II-Battle.html'],['economy.html','Idle-II-Economy.html'],['special.html','Idle-II-special.html'],['bonds.html','Idle-II-Bonds.html'],['summon.html','Idle-II-Summon.html'],['heroes.html','Idle-II-Heroes.html'],['session.html','Idle-II.html'],['inventory.html','Idle-II-Inventory.html']]){
await build({configFile:false,base:'./',plugins:[vue()],build:{assetsInlineLimit:entry==='farm.html'?Infinity:4096,outDir:'node_modules/.idle-inline',rollupOptions:{input:entry}}})
const html=fs.readFileSync('node_modules/.idle-inline/'+entry,'utf8')
const read=p=>fs.readFileSync('node_modules/.idle-inline/'+p,'utf8')
// Keep encoding ahead of the inlined bundle even when Android supplies a legacy charset.
const standalone='\uFEFF'+html.replace('<meta charset="utf-8">','').replace(/<html[^>]*>/,'$&<meta charset="utf-8">')
fs.writeFileSync('dist-sandboxes/'+file,standalone.replace('<a href="./index.html">← Лаборатория</a>','').replace(/<script[^>]*src="([^"]+)"><\/script>/,(_,p)=>'<script type="module">'+read(p)+'</script>').replace(/<link[^>]*href="([^"]+)">/,(_,p)=>'<style>'+read(p)+'</style>'))
}
