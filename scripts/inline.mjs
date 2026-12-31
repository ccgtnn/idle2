import {bundleWatch} from './watch.mjs'
import vue from '@vitejs/plugin-vue'
import {bundleForest} from './forest-lights.mjs'
import {build} from 'vite'
import fs from 'node:fs'
import {bundleCards} from './cards.mjs'
fs.mkdirSync("dist-sandboxes",{recursive:true})
if(!process.argv[2]||process.argv[2]==='watch')fs.writeFileSync('dist-sandboxes/Idle-II-Watch.html',bundleWatch(process.cwd(),true))
if(!process.argv[2]||process.argv[2]==='forest-lights')fs.writeFileSync('dist-sandboxes/Idle-II-Forest-Lights.html',await bundleForest())
if(!process.argv[2]||process.argv[2]==='cards')fs.writeFileSync('dist-sandboxes/Idle-II-Cards.html',await bundleCards())
for(const [entry,file] of [['dungeon.html','Idle-II-Dungeon.html'],['battle.html','Idle-II-Battle.html'],['economy.html','Idle-II-Economy.html'],['special.html','Idle-II-special.html'],['bonds.html','Idle-II-Bonds.html'],['summon.html','Idle-II-Summon.html'],['heroes.html','Idle-II-Heroes.html'],['session.html','Idle-II.html'],['inventory.html','Idle-II-Inventory.html']]){
if(process.argv[2]&&entry!==process.argv[2]+".html")continue
await build({configFile:false,base:'./',plugins:[vue()],build:{assetsInlineLimit:Infinity,outDir:'node_modules/.idle-inline',rollupOptions:{input:entry}}})
const html=fs.readFileSync('node_modules/.idle-inline/'+entry,'utf8')
const read=p=>fs.readFileSync('node_modules/.idle-inline/'+p,'utf8')
// Keep encoding ahead of the inlined bundle even when Android supplies a legacy charset.
const standalone='\uFEFF'+html.replace('<meta charset="utf-8">','').replace(/<html[^>]*>/,'$&<meta charset="utf-8">')
fs.writeFileSync('dist-sandboxes/'+file,standalone.replace('<a href="./index.html">← Лаборатория</a>','').replace(/<script[^>]*src="([^"]+)"><\/script>/,(_,p)=>'<script type="module">'+read(p)+'</script>').replace(/<link[^>]*href="([^"]+)">/,(_,p)=>'<style>'+read(p)+'</style>'))
}
