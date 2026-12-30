// Each atlas contains three rarities (rows) and four equipment slots (columns).
// The original transparent artwork is in equipment/; Vite embeds the WebP files.
// GearIcon.vue declares the images once. Inline styles only carry a short reference.
import {icon} from '../../modules/inventory/wallet'

export function equipmentIcon(slot:number,tier=0){
 if(slot===4)return icon('ingot')
 return {
  backgroundImage:tier<3?'var(--gear-common)':'var(--gear-epic)',
  backgroundPosition:(slot*100/3)+'% '+(tier%3*50)+'%',
  backgroundSize:'400% 300%',
 }
}
