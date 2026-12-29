import {globSync,readFileSync,statSync} from 'node:fs'
import {resolve} from 'node:path'

import {farmContext} from './farm-context.mjs'

// Read the graph already validated by check.mjs. Never read a save or print artwork.
export function context(edges,query='',root=process.cwd()){
 const files=[...edges.keys()]
 const names=[...new Set(files.filter(x=>x.startsWith('modules/')).map(x=>x.split('/')[1]))].sort()
 if(!query)return ['npm run ctx -- <модуль>[/подмодуль]',names.map(n=>n==='special'?'pip-boy':n).join(', '),'Примеры: economy/rewards, pip-boy/training, bonds/memory']
 const key=query.replace(/^pip-boy(?=\/|$)/i,'special').replace(/^(src\/)?modules\//,'').replace(/\/$/,'')
 const [name,part]=key.split('/')
 if(name==='farm')return farmContext(edges,key,root)
 const prefix='modules/'+key
 const selected=files.filter(f=>f===prefix||f.startsWith(prefix+'/')||f.slice(0,f.lastIndexOf('.')).toLowerCase()===prefix.toLowerCase())
 if(!selected.length)throw Error('Нет такого модуля или файла: '+key+'. Доступны '+names.map(n=>n==='special'?'pip-boy':n).join(', '))
 const assets=f=>/(^|\/)(art|assets?)(\.|\/)/i.test(f)
 const lines=['Задача · '+key.replace(/^special/,'Pip-Boy')]
 let bytes=0
 for(const f of selected.sort()){
  if(assets(f)){ lines.push('Ассет · src/'+f+' (пропустить)');continue }
  bytes+=statSync(resolve(root,'src',f)).size
  lines.push('src/'+f+' → '+(edges.get(f).join(', ')||'—'))
 }
 lines.push('Исходники без арт-файлов · '+bytes+' байт. Оценка при 2–4 байтах на токен · '+Math.ceil(bytes/4)+'–'+Math.ceil(bytes/2))
 const consumers=files.filter(f=>!selected.includes(f)&&edges.get(f).some(d=>selected.includes(d)))
 lines.push('Прямые потребители · '+(consumers.join(', ')||'нет'))
 const entry='modules/'+name+'/index.ts'
 if(edges.has(entry))lines.push('Вход · src/'+entry)
 const tests=globSync('tests/**/*',{cwd:root}).filter(f=>f.startsWith('tests/'+name+'.')||f.startsWith('tests/'+name+'-')||f.startsWith('tests/'+name+'/'))
 const mobile=globSync('tests/mobile/'+name+'*.mjs',{cwd:root})
 if(tests.length)lines.push('Локально · npm test -- '+tests.sort().join(' '))
 if(mobile.length)lines.push('UI · '+mobile.sort().join(', ')+' · CHROME=/path/to/chrome npm run mobile')
 if(['special','economy','inventory'].includes(name))lines.push('Контракт · docs/special-economy.md')
 const map=readFileSync(resolve(root,'docs/idle1-map.md'),'utf8')
 const rows=map.split('\n').filter(l=>l.startsWith('| '+(name==='special'?'Pip-Boy':name)+' |'))
 const matches=part?rows.filter(l=>l.toLowerCase().includes(part.toLowerCase())):[]
 lines.push('Idle I · docs/idle1-map.md',...(matches.length?matches:rows).map(l=>l.split('|')[2].trim()))
 if(!rows.length)lines.push('Прямой аналог не указан. Сверить DEV-MAP.')
 return lines
}
