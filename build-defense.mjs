import vue from '@vitejs/plugin-vue'
import {build} from 'vite'
import {writeFileSync} from 'node:fs'
const {output}=await build({configFile:false,plugins:[vue()],build:{write:false,assetsInlineLimit:Infinity,cssCodeSplit:false,rollupOptions:{input:'defense-preview.ts'}}})
writeFileSync('Idle2-TD.html','<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Феллария • Лесная поляна</title><style>'+output.find(x=>x.type==='asset').source+'</style><div id="app"></div><script type="module">'+output.find(x=>x.type==='chunk').code+'</script></html>')
