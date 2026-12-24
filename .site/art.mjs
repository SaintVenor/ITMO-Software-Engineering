const r=x=>Number(x.toFixed(2))
const line=(pts,attr='')=>`<polyline points="${pts.map(([x,y])=>r(x)+','+r(y)).join(' ')}" ${attr}/>`
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const curve=(n,fn,attr)=>line(Array.from({length:n+1},(_,i)=>fn(i/n)),attr)
export function art(k){
 let g=''
 if(k==='math'){
  const point=(u,v)=>[200+(u-v)*62,82+(u+v)*24-(u*u-v*v)*38]
  g=range(22,i=>curve(36,t=>point(i/10.5-1,t*2-1))+curve(36,t=>point(t*2-1,i/10.5-1)))
 }
 return `<svg class="art" width="290" height="130" viewBox="0 0 400 164" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round">${g}</svg>`
}
