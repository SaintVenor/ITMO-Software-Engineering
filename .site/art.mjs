const r=x=>Number(x.toFixed(2))
const line=(pts,attr='')=>`<polyline points="${pts.map(([x,y])=>r(x)+','+r(y)).join(' ')}" ${attr}/>`
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const curve=(n,fn,attr)=>line(Array.from({length:n+1},(_,i)=>fn(i/n)),attr)
const oval=(x,y,w,h,fill='none')=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill}"/>`
const plane=(pts,fill='var(--paper)')=>line([...pts,pts[0]],`fill="${fill}"`)
const dot=(x,y,s=3)=>oval(x,y,s,s,'currentColor')
export function art(k){
 let g=''
 if(k==='math'){
  const point=(u,v)=>[200+(u-v)*62,82+(u+v)*24-(u*u-v*v)*38]
  g=range(22,i=>curve(36,t=>point(i/10.5-1,t*2-1))+curve(36,t=>point(t*2-1,i/10.5-1)))
 }else if(k==='db'){
  for(const y of [106,73,40]){
   g+=`<path fill="var(--paper)" d="M137 ${y} v22 a63 19 0 0 0 126 0 v-22Z"/>`
   g+=range(14,i=>{let a=i/26*Math.PI;let x=200+63*Math.cos(a),v=y+19*Math.sin(a);return line([[x,v],[x,v+22]])})
   g+=oval(200,y,63,19,'var(--paper)')+dot(156,y+24,2.4)+dot(165,y+26,2.4)
  }
  g+=range(4,i=>oval(200,40,52-i*10,15-i*3))
  g+=line([[131,72],[94,61],[76,66]])+dot(76,66)+line([[268,101],[291,108],[326,97]])+dot(326,97)
 }else if(k==='oop'){
  function cube(x,y){
   return plane([[x,y],[x+36,y+17],[x,y+34],[x-36,y+17]])+
    plane([[x-36,y+17],[x,y+34],[x,y+71],[x-36,y+54]])+
    plane([[x+36,y+17],[x,y+34],[x,y+71],[x+36,y+54]])+
    range(11,i=>line([[x+i*3,y+34-i*1.41],[x+i*3,y+71-i*1.41]]))
  }
  g=line([[104,86],[200,132],[296,86],[200,40],[104,86]],'stroke-dasharray="4 4"')+cube(200,12)+cube(147,66)+cube(253,66)
 }else if(k==='prob'){
  const pt=t=>[73+t*254,130-107*Math.exp(-(((t-.5)*5.5)**2))]
  g=line([[65,130],[335,130]])+range(45,i=>line([[80+i*5.45,130],pt((7+i*5.45)/254)]))+curve(80,pt,'stroke-width="2.3"')+
   line([[200,15],[200,139]],'stroke-dasharray="4 4"')+dot(200,23)+curve(60,t=>[73+t*254,130-53*Math.exp(-(((t-.62)*4.3)**2))],'stroke-dasharray="3 3"')
 }else if(k==='ai'){
  let pts=[3,5,6,4,2].map((n,i)=>Array.from({length:n},(_,j)=>[84+i*58,82+24*(j-(n-1)/2)]))
  for(let i=1;i<pts.length;i++)for(let a of pts[i-1])for(let b of pts[i])g+=line([a,b],'opacity=".56"')
  for(let a of pts.flat())g+=oval(...a,6, 'var(--paper)')+dot(...a,2.2)
 }else{
  for(let i=4;i>=0;i--){
   let y=i*7
   g+=plane([[120,49+y],[234,11+y],[280,92+y],[166,131+y]])
  }
  g+=range(5,i=>line([[157+i*6,56+i*10],[224+i*6,33+i*10]],'stroke-width="2"'))+
   range(5,i=>line([[141+i*6,60+i*10],[145+i*6,62+i*10],[148+i*6,55+i*10]],'stroke-width="2"'))
 }
 return `<svg class="art" viewBox="0 0 400 164" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round">${g}</svg>`
}
