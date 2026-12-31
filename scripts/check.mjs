import {globSync,readFileSync,existsSync} from 'node:fs'
import {dirname,resolve,relative} from 'node:path'
import ts from 'typescript'
import {context} from './context.mjs'
import {parse} from 'vue/compiler-sfc'
export function check(root='src'){
 const files=globSync('**/*',{cwd:root,withFileTypes:true}).filter(d=>d.isFile()).map(d=>relative(root,resolve(d.parentPath,d.name)))
 const edges=new Map()
 for(const file of files){
  if(file.endsWith('.css')||file==='apps/fellaria.webp'||(file.startsWith('apps/game/')&&file.endsWith('.webp'))||(/^apps\/progress\/equipment\/(common-rare|epic-mythic)\.webp$/.test(file)))continue
  if(file!=='apps/forest-lights/main.js'&&!/\.(vue|ts)$/.test(file))throw Error(file)
  const source=readFileSync(resolve(root,file),'utf8')
  const desc=file.endsWith('.vue')?parse(source).descriptor:null
  const code=desc?[desc.script,desc.scriptSetup].map(s=>s?.content).join('\n'):source
  const [area,mod]=file.split('/')
  const pure=area==='modules'||area==='core'
  const links=[]
  edges.set(file,links)
  function visit(n){
   if(ts.isIdentifier(n)&&area==='modules'&&/^(window|document|globalThis|indexedDB|localStorage|sessionStorage|Date|performance|random|fetch|crypto)$/.test(n.text))throw Error('global '+file)
   if(n.kind===ts.SyntaxKind.ImportKeyword||ts.isIdentifier(n)&&n.text==='require')throw Error('dynamic '+file)
   if(n.moduleSpecifier){
    const p=n.moduleSpecifier.text
    if((!pure||file.endsWith('.vue')||file.endsWith('start.ts'))&&p==='vue')return
    if(!p.startsWith('.'))throw Error('external '+file)
    const base=relative(root,resolve(root,dirname(file),p))
    const target=[base,base+'.ts',base+'/index.ts'].find(x=>files.includes(x))
    if(!target)throw Error('unknown '+p)
    const [a,m]=target.split('/')
    if(file==='apps/forest-lights/main.js'&&target!=='modules/forest-lights/index.ts')throw Error('forest boundary '+target)
    if(target==='style.css')return
    if(pure&&a!=='core'&&!(area==='modules'&&a===area&&m===mod))throw Error('boundary '+file+' -> '+target)
    if(!pure&&a==='modules'&&target!=='modules/'+m+'/index.ts'){
     const allowed=(file.startsWith('apps/game/')&&target==='modules/battle/Player.vue')||
      (file.startsWith('apps/cards/')&&target==='modules/cards/start.ts')||
     (file.startsWith('apps/game/')&&['modules/dungeon/Screen.vue','modules/dungeon/contract.ts'].includes(target))||
      target==='modules/summon/art.ts'||target==='modules/special/ui.ts'||
      target==='modules/inventory/wallet.ts'||target==='modules/economy/earned.ts'||target==='modules/economy/production.ts'||
      (file.startsWith('apps/game/')&&target==='modules/special/personal.ts')||
      (file.startsWith('apps/lab/')&&target==='modules/special/demo.ts')
     if(!allowed)throw Error('private '+target)
    }
    if(area==='apps'&&a==='apps'&&['game','lab'].includes(m)&&m!==mod)throw Error('boundary '+file+' -> '+target)
    links.push(target)
   }
   ts.forEachChild(n,visit)
  }
  visit(ts.createSourceFile(file,code,ts.ScriptTarget.Latest))
 }
 const seen=new Set(),path=new Set()
 function walk(f){
  if(path.has(f))throw Error('cycle '+f)
  if(seen.has(f))return
  seen.add(f);path.add(f)
  for(const to of edges.get(f)??[])walk(to)
  path.delete(f)
 }
 edges.forEach((_,f)=>walk(f))
 return edges
}
if(process.argv[1]===import.meta.filename){
 const edges=check()
 for(const name of globSync('*',{cwd:'src/modules'})){
  if(!existsSync('tests/'+name+'.test.ts'))throw Error('Missing test '+name)
 }
 if(process.argv[2]==='ctx'){
  console.log(context(edges,process.argv[3]).join('\n'))
 }else console.log('Границы проверены')
}
