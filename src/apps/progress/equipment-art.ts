// Each atlas contains three rarities (rows) and four equipment slots (columns).
// The original transparent artwork is in equipment/; Vite embeds the WebP files.
import commonRare from './equipment/common-rare.webp'
import epicMythic from './equipment/epic-mythic.webp'
import {icon} from '../../modules/inventory/wallet'

export function equipmentIcon(slot:number,tier=0){
 if(slot===4)return icon('ingot')
 return {
  backgroundImage:'url('+ (tier<3?commonRare:epicMythic) +')',
  backgroundPosition:(slot*100/3)+'% '+(tier%3*50)+'%',
  backgroundSize:'400% 300%',
 }
}
