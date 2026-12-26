<template>
  <svg class="sky" viewBox="0 0 400 740" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="dusk" x2="0" y2="1">
        <stop stop-color="#0d1028"/><stop offset=".26" stop-color="#503350"/>
        <stop offset=".475" stop-color="#e88165"/><stop offset=".51" stop-color="#ffcf87"/>
        <stop offset=".58" stop-color="#375268"/><stop offset="1" stop-color="#071421"/>
      </linearGradient>
      <linearGradient id="rock" x2="0" y2="1">
        <stop stop-color="#473553"/><stop offset="1" stop-color="#192339"/>
      </linearGradient>
      <path id="fir" d="M0 0 -5 19 -2 18 -10 33 -5 30 -14 50 -7 48 -19 68 -3 65 -2 76H2L3 65 19 68 7 48 14 50 5 30 10 33 2 18 5 19Z"/>
      <g id="woods">
        <use v-for="n in 22" :key="n" href="#fir" :transform="'translate('+(n*10-18)+' '+(n*5+n*n%19)+') scale('+(1.5-n*.05)+')'"/>
      </g>
    </defs>
    <path fill="url(#dusk)" d="M0 0H400V740H0Z"/>
    <g fill="#ffe1b9">
      <circle v-for="n in 115" :key="n" :cx="n*137%400" :cy="n*n*59%333" :r=".3+n%5*.16" :opacity=".22+n%6*.1"/>
    </g>
    <circle cx="200" cy="365" r="53" fill="#ffe2a3"/>
    <path fill="#a75a62" d="M0 245 35 300 60 287 98 347 146 330 186 375 226 358 255 329 274 341 342 249 400 304V485H0Z"/>
    <path fill="url(#rock)" d="M0 223 60 343 89 318 107 361 199 403 250 378 296 320 321 343 374 266 400 277V740H0Z"/>
    <path fill="#fa967d" opacity=".55" d="m0 223 60 120 -22 -17ZM89 318 107 361 83 342ZM374 266 342 334 321 343Z"/>
    <g fill="#172036"><use href="#woods" y="277"/><use href="#woods" transform="translate(400 285) scale(-1 1)"/></g>
    <path fill="#192238" d="M0 362 199 398 400 370V740H0Z"/>
    <path fill="#266177" opacity=".5" d="M188 389 138 407 211 418 49 465 206 481 0 582V740H400V562L185 472 282 455 188 439 244 415 167 405Z"/>
    <g fill="#0b1828"><use href="#woods" transform="translate(0 330) scale(1.45 2.4)"/><use href="#woods" transform="translate(400 335) scale(-1.45 2.4)"/></g>
    <path fill="#071625" d="M0 480Q200 701 400 486V740H0Z"/>
    <g fill="none" stroke="#ffd887" opacity=".25" transform="translate(200 370)">
      <circle r="178"/><circle r="184"/><circle r="241"/>
      <path v-for="i in 48" :key="i" :transform="'rotate('+i*7.5+')'" d="M0 171V184"/>
    </g>
  </svg>
</template>
<style scoped>.sky{position:absolute;inset:0;height:100%;width:100%}</style>
