import {readdirSync} from 'node:fs'
export const names=readdirSync('src/modules',{withFileTypes:true})
 .filter(entry=>entry.isDirectory()).map(entry=>entry.name).sort()

// Both the combined sandbox and isolated sandbox smoke build use the same asset namespace.
export const sandboxAssetFileNames=asset=>asset.originalFileNames.some(path=>/(?:^|\/)art\/cards\//.test(path.replaceAll('\\','/')))
 ?'assets/cards-art/[hash][extname]':'assets/[name]-[hash][extname]'
