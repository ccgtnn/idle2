import {execFileSync} from 'node:child_process'
import {build} from 'vite'
import {createHash} from 'node:crypto'
import vue from '@vitejs/plugin-vue'
import {resolve,relative} from 'node:path'
import {mkdirSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs'

// One self-contained document per entry. No public/ copying or shared chunks.
export async function bundle(mode,root=process.cwd()){
 if(!['game','lab'].includes(mode))throw Error('Unknown build')
 const game=mode==='game'
 const output=await build({root,configFile:false,define:{'import.meta.env.VITE_FARM':JSON.stringify(process.env.VITE_FARM??'on')},publicDir:false,logLevel:'silent',plugins:[vue(),{
  name:'isolation',
  moduleParsed({id}){
   const path=relative(root,id).split('?')[0].replaceAll('\\','/')
   const forbidden=game?/^src\/(apps\/lab\/|modules\/special\/(demo|lab|Preview)\.)/:/^src\/(apps\/game\/|modules\/special\/personal\.|core\/live-clock\.)/
   if(game && path==='src/modules/defense/index.ts')return
   if(game && /^src\/modules\/battle\/((index|model|engine|combat|skills|movement)\.ts|(Player|Arena|Beast|Horizon)\.vue)$/.test(path))return
   if(forbidden.test(path)||/^src\/modules\/(?!bonds\/(index|personality|memory|progress|dialogue)\.ts$|heroes\/(index|kits|gear)\.ts$|summon\/(index|art)\.ts$|special\/|inventory\/(wallet|art)\.ts$|economy\/(balance|earned|production)\.ts$)/.test(path))throw Error('Forbidden dependency '+path)
  }
 }],build:{write:false,assetsInlineLimit:Infinity,cssCodeSplit:false,
  rollupOptions:{input:resolve(root,'src/apps/'+mode+'/main.ts'),output:{inlineDynamicImports:true}}}})
 const files=output.output
 const js=files.find(f=>f.type==='chunk')?.code
 const css=files.find(f=>f.fileName.endsWith('.css'))?.source
 if(files.length!==2||!js||!css)throw Error('Unexpected asset or chunk')
 const title=game?'Феллария · Idle II':'Лаборатория · Idle II'
 return '\uFEFF<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#102f31">'+(game?'<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon-192.png">':'')+'<title>'+title+'</title><style>'+css+'</style><div id="app"></div><script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script></html>'
}
if(process.argv[1]===import.meta.filename){
 const mode=process.argv[2],html=await bundle(mode)
 const out=mode==='game'?'dist':'dist-lab'
 rmSync(out,{recursive:true,force:true})
 mkdirSync(out)
 for(const file of mode==='game'?['index','special','diary']:['index'])writeFileSync(out+'/'+file+'.html',html)
 if(mode==='game'){
  cpSync('pwa',out,{recursive:true})
  if(process.env.VITE_FARM!=='off'){
   execFileSync(process.execPath,['scripts/inline.mjs','farm'],{stdio:'inherit'})
   cpSync('dist-sandboxes/Fellaria-Farm.html',out+'/farm.html')
  }
  const hash=createHash('sha256').update(html)
  for(const file of ['manifest.webmanifest','icon-192.png','icon-512.png','sw.js'])hash.update(readFileSync(out+'/'+file))
  writeFileSync(out+'/sw.js',readFileSync('pwa/sw.js','utf8').replace('__VERSION__',hash.digest('hex')))
 }
 console.log(mode,Buffer.byteLength(html),'bytes')
}
