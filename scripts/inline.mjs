import vue from '@vitejs/plugin-vue'
import {build} from 'vite'
await build({configFile:false,base:'./',plugins:[vue()],build:{outDir:'node_modules/.idle-inline',rollupOptions:{input:'session.html'}}})
import fs from 'node:fs'
const html=fs.readFileSync('node_modules/.idle-inline/session.html','utf8')
const read=p=>fs.readFileSync('node_modules/.idle-inline/'+p,'utf8')
fs.writeFileSync('dist/Idle-II.html',html.replace('<a href="./index.html">← Лаборатория</a>','').replace(/<script[^>]*src="([^"]+)"><\/script>/,(_,p)=>'<script type="module">'+read(p)+'</script>').replace(/<link[^>]*href="([^"]+)">/,(_,p)=>'<style>'+read(p)+'</style>'))
