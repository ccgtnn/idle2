import vue from '@vitejs/plugin-vue'
import {build} from 'vite'
import fs from 'node:fs'
for(const [entry,file] of [['session.html','Idle-II.html'],['inventory.html','Idle-II-Inventory.html']]){
await build({configFile:false,base:'./',plugins:[vue()],build:{outDir:'node_modules/.idle-inline',rollupOptions:{input:entry}}})
const html=fs.readFileSync('node_modules/.idle-inline/'+entry,'utf8')
const read=p=>fs.readFileSync('node_modules/.idle-inline/'+p,'utf8')
fs.writeFileSync('dist/'+file,html.replace('<a href="./index.html">← Лаборатория</a>','').replace(/<script[^>]*src="([^"]+)"><\/script>/,(_,p)=>'<script type="module">'+read(p)+'</script>').replace(/<link[^>]*href="([^"]+)">/,(_,p)=>'<style>'+read(p)+'</style>'))
}
