// Renderer preference belongs to the device, not the portable farm save.
export type GraphicsMode='canvas'|'css'|'low'
export function graphicsMode(saved:string|null):GraphicsMode{
 return saved==='low'||saved==='css'?saved:'canvas'
}
export function nextGraphics(mode:GraphicsMode):GraphicsMode{
 return mode==='canvas'?'css':mode==='css'?'low':'canvas'
}
export const graphicsLabels:Record<GraphicsMode,string>={canvas:'Canvas',css:'CSS',low:'экономная'}
