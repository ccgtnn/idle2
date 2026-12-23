<template>
 <!-- Keep one noise value across each raster line. Red drives horizontal
      displacement, green stays neutral so vertical positions are preserved. -->
 <svg width="0" height="0" aria-hidden="true" style="position:absolute">
  <defs>
   <filter v-for="(scale,n) in [54,32,12]" :key="scale" :id="'sync-'+n"
    x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" :baseFrequency="'0 '+[0.022,0.049,0.013][n]"
      :seed="13+n*9" numOctaves="2" result="raster"/>
    <feColorMatrix in="raster" type="matrix" result="offset"
     values="2.8 0 0 0 -0.9  0 0 0 0 0.5  0 0 0 0 0  0 0 0 0 1"/>
    <feDisplacementMap in="SourceGraphic" in2="offset" :scale="scale"
     xChannelSelector="R" yChannelSelector="G"/>
   </filter>
  </defs>
 </svg>
</template>
