import {bundleForest} from './forest-lights.mjs'
import {build} from 'vite'
import {createHash} from 'node:crypto'
import {bundleGarden} from './garden.mjs'
import {bundleCards} from './cards.mjs'
import vue from '@vitejs/plugin-vue'
import {resolve,relative} from 'node:path'
import {mkdirSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs'

// The generated CSS is inserted into the root HTML, so its URLs must resolve from there.
function assetName(asset){
 if(asset.names.some(name=>name.endsWith('.css')))return 'app.css'
 const paths=asset.originalFileNames
 const prefix=paths.some(path=>path.startsWith('art/dungeon/'))?'depths-':
  paths.some(path=>path.startsWith('src/apps/'))?'screen-':''
 return 'assets/'+prefix+'[name]-[hash][extname]'
}
export async function bundle(mode,root=process.cwd(),images=new Map()){
 if(!['game','lab'].includes(mode))throw Error('Unknown build')
 const game=mode==='game'
 const output=await build({root,base:"./",configFile:false,publicDir:false,logLevel:'silent',plugins:[vue({features:{customElement:/modules\/dungeon\/.*\.vue$/}}),{
  name:'isolation',
  moduleParsed({id}){
   const path=relative(root,id).split('?')[0].replaceAll('\\','/')
   const forbidden=game?/^src\/(apps\/lab\/|modules\/special\/(demo|lab|Preview)\.)/:/^src\/(apps\/game\/|modules\/special\/personal\.|core\/live-clock\.)/
   if(path.startsWith('src/apps/forest-lights/'))throw Error('Forbidden dependency '+path)
   if(path.startsWith('src/apps/cards/')&&(!game||path!=='src/apps/cards/roster.ts'))throw Error('Forbidden dependency '+path)
   if(game&&/^src\/modules\/dungeon\/(?!start\.|journey\.|Lab)/.test(path))return
   if(game && path==='src/modules/defense/index.ts')return
   if(game && /^src\/modules\/battle\/((index|model|engine|combat|skills|abilities\/(context|hunters|researchers|healers|sleepers|awakened|allies|enemies)|movement)\.ts|(Player|Arena|Beast|Horizon)\.vue)$/.test(path))return
   if(forbidden.test(path)||/^src\/modules\/(?!bonds\/(index|personality|memory|progress|dialogue)\.ts$|heroes\/(index|kits|gear)\.ts$|summon\/(index|art)\.ts$|special\/|inventory\/(wallet|art)\.ts$|economy\/(balance|earned|production)\.ts$)/.test(path))throw Error('Forbidden dependency '+path)
  }
 }],build:{write:false,assetsInlineLimit(file,bytes){
  // Keep the clearing and Celestia visible before the offline cache is ready.
  const path=relative(root,file).replaceAll('\\','/')
  if(game&&path.startsWith('src/apps/')&&path.endsWith('.webp')){
   return path==='src/apps/fellaria.webp'||bytes.length<96*1024
  }
  return !path.startsWith('art/') || path==='art/ssr/researchers/celestia.webp'
 },cssCodeSplit:false,
  rollupOptions:{input:resolve(root,'src/apps/'+mode+'/main.ts'),output:{entryFileNames:'app.js',inlineDynamicImports:true,assetFileNames:assetName}}}})
 const files=output.output
 const js=files.find(f=>f.type==='chunk')?.code
 const css=files.find(f=>f.fileName.endsWith('.css'))?.source
 for(const file of files){
  if(file.type==='asset' && file.fileName.endsWith('.webp') &&
     file.originalFileNames.length && file.originalFileNames.every(name=>name.startsWith('art/')||game&&name.startsWith('src/apps/')))images.set(file.fileName,file.source)
 }
 if(files.length!==2+images.size||!js||!css)throw Error('Unexpected asset or chunk')
 const title=game?'Феллария · Idle II':'Лаборатория · Idle II'
 return '\uFEFF<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#102f31">'+(game?'<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon-192.png">':'')+'<title>'+title+'</title><style>'+css+'</style><div id="app"></div><script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script></html>'
}
if(process.argv[1]===import.meta.filename){
 const mode=process.argv[2],images=new Map(),html=await bundle(mode,process.cwd(),images)
 const out=mode==='game'?'dist':'dist-lab'
 rmSync(out,{recursive:true,force:true})
 mkdirSync(out+'/assets',{recursive:true})
 for(const [name,bytes] of images)writeFileSync(out+'/'+name,bytes)
 for(const file of mode==='game'?['index','special','diary']:['index'])writeFileSync(out+'/'+file+'.html',html)
 if(mode==='game'){
  const forest=await bundleForest(true)
  writeFileSync(out+'/forest-lights.html',forest)
  const garden=process.env.VITE_GARDEN!=='off'?await bundleGarden():null
  if(garden)writeFileSync(out+'/garden.html',garden)
  const cardImages=new Map()
  writeFileSync(out+'/cards.html',await bundleCards(process.cwd(),cardImages))
  mkdirSync(out+'/assets/cards-art',{recursive:true})
  for(const [name,bytes] of cardImages)writeFileSync(out+'/'+name,bytes)
  // Keep the downloadable single-file game independent of the web cache.
  const embedded=new Set()
  const standalone=html.replace(/(?:\.\/)?(assets\/[\w-]+\.webp)/g,(url,name)=>{
   const bytes=images.get(name)
   if(!bytes)return url
   embedded.add(name)
   return 'data:image/webp;base64,'+Buffer.from(bytes).toString('base64')
  })
  if(!images.size||embedded.size!==images.size)throw Error('Incomplete standalone images')
  writeFileSync(out+'/standalone.html',standalone)
  cpSync('pwa',out,{recursive:true})
  const hash=createHash('sha256').update(html).update(forest).update(readFileSync(out+'/cards.html'))
  if(garden)hash.update(garden)
  for(const file of ['manifest.webmanifest','icon-192.png','icon-512.png','sw.js'])hash.update(readFileSync(out+'/'+file))
  writeFileSync(out+'/sw.js',readFileSync('pwa/sw.js','utf8').replace('__VERSION__',hash.digest('hex')).replace('/*IMAGE_FILES*/',JSON.stringify([...images.keys()]).slice(1,-1)))
 }
 console.log(mode,Buffer.byteLength(html),'bytes')
}
