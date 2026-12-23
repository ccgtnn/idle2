import {readdirSync} from 'node:fs'
export const names=readdirSync('src/modules',{withFileTypes:true})
 .filter(entry=>entry.isDirectory()).map(entry=>entry.name).sort()
