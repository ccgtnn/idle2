import {build} from 'vite'
import vue from '@vitejs/plugin-vue'
import {resolve} from 'node:path'
export async function bundleCards(root=process.cwd()){
 const result=await build({root,configFile:false,publicDir:false,logLevel:'silent',plugins:[vue()],build:{write:false,assetsInlineLimit:Infinity,cssCodeSplit:false,rollupOptions:{input:resolve(root,'src/apps/cards/main.ts'),output:{inlineDynamicImports:true}}}})
 const js=result.output.find(f=>f.type==='chunk')?.code
 const css=result.output.find(f=>f.fileName.endsWith('.css'))?.source
 if(result.output.length!==2||!js||!css)throw Error('Unexpected cards assets')
 return '\uFEFF<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#08131b"><title>Idle II · Хроники Скверны</title><style>'+css+'</style><div id="app"></div><script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script></html>'
}
