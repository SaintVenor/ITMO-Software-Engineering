const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],root=document.documentElement
function put(k,v){try{localStorage.setItem('itmo:'+k,v)}catch{}}
function get(k){try{return localStorage.getItem('itmo:'+k)}catch{}}
$('#theme').onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';put('theme',root.dataset.theme)}
const norm=s=>s.toLowerCase().replaceAll('ё','е')
const input=$('#search input'),results=$('#results')
function search(){
 results.replaceChildren()
 const q=norm(input.value.trim())
 let hits=catalog.map(([title,c,url,text,num])=>{
  const i=q?norm(text).indexOf(q):-1
  const rank=!q?1:norm(title).includes(q)?3:norm(c+' '+num+' '+title).includes(q)?2:i>=0?1:0
  return {title,c,url,text,num,i,rank}
 }).filter(r=>r.rank).sort((a,b)=>b.rank-a.rank).slice(0,40)
 if(!hits.length)results.textContent='Ничего не найдено'
 for(const {title,c,url,text,num,i} of hits){
  const a=document.createElement('a');a.href=url
  const b=document.createElement('b'),label=document.createElement('small')
  label.textContent=c+' · '+num;b.textContent=title
  a.append(label,b)
  if(i>=0){const s=document.createElement('span'),m=document.createElement('mark')
   m.textContent=text.slice(i,i+q.length)
   s.append((i>45?'…':'')+text.slice(Math.max(0,i-45),i),m,text.slice(i+q.length,i+q.length+60)+'…');a.append(s)}
  results.append(a)
 }
}
$('#find').onclick=()=>{input.value='';search();$('#search').showModal();input.focus()}
input.oninput=search
input.onkeydown=e=>{
 if(e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();const a=results.querySelector('a');if(a)e.key==='Enter'?a.click():a.focus()}
}
results.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();(e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||input)?.focus()}}
for(const d of all('dialog'))d.onclick=e=>{if(e.target===d)d.close()}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){delete root.dataset.panel;$('#search').close()}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#find').click()}
})
const course=document.body.dataset.course,uri=location.pathname.split('/').pop()
const folders=all('details[data-id]'),bulk=$('#bulk'),resume=$('#resume')
function updateBulk(){
 if(bulk)bulk.querySelector('span').textContent=folders.every(d=>d.open)?'Свернуть всё':'Развернуть всё'
}
if(bulk){
 const link=all('.leaf').find(a=>a.getAttribute('href')===get(course?'last:'+course:'last'))
 if(link){
  resume.href=link.href
  resume.textContent='Продолжить · '+link.closest('.subject').querySelector('.subject-name').textContent+' / '+link.querySelector('span').textContent
  resume.hidden=false
 }
 bulk.onclick=()=>{
  const open=!folders.every(d=>d.open)
  for(const d of folders)d.open=open
  updateBulk()
 }
}
for(const d of folders){
 const k='branch:'+d.dataset.id
 if(!course&&get(k)!==null)d.open=get(k)==='1'
 d.addEventListener('toggle',event=>{
  if(event.target!==d)return
  if(!course||event.oldState==='open'||d.matches(':focus-within'))put(k,d.open?'1':'0')
  updateBulk()
 })
}
for(const a of all('.leaf'))a.addEventListener('click',()=>{
 put('last',a.getAttribute('href'))
 put('last:'+a.closest('.subject').dataset.id,a.getAttribute('href'))
})
updateBulk()

if($('article')){
 const mobile=()=>innerWidth<=1100
 const active=$('.current')
 if(active)$('#left').scrollTop=Math.max(0,active.offsetTop-$('#left').clientHeight*.65)
 put('last:'+course,uri);put('last',uri)
 for(const [button,side] of [['tree','left'],['toc','right']]){
  if(get(side)==='hide')root.classList.add('hide-'+side)
  $('#'+button).onclick=()=>{
   if(mobile()){root.dataset.panel=root.dataset.panel===side?'':side;return}
   put(side,root.classList.toggle('hide-'+side)?'hide':'show')
  }
 }
 $('.shade').onclick=()=>delete root.dataset.panel
 for(const a of all('aside a'))a.onclick=()=>delete root.dataset.panel
 const sizes=[16,18,20,22]
 let size=Number(get('font'))||18
 const apply=()=>root.style.setProperty('--reading',size+'px')
 apply()
 $('#font').onclick=()=>{size=sizes[(sizes.indexOf(size)+1)%sizes.length];put('font',size);apply()}
 for(const btn of all('.figure'))btn.onclick=()=>{$('#zoom img').src=btn.firstChild.src;$('#zoom').showModal()}
 $('#closeZoom').onclick=()=>$('#zoom').close()
 for(const b of all('.copy'))b.onclick=async()=>{
  try{await navigator.clipboard.writeText(b.closest('.snippet').querySelector('code').textContent);b.textContent='Скопировано'}catch{b.textContent='Выделите код вручную'}
  setTimeout(()=>b.textContent='Копировать',1800)
 }
 for(const [i,box] of all('.question input').entries()){
  const key=uri+':check:'+i
  if(get(key)!=null)box.checked=get(key)==='yes'
  box.onchange=()=>put(key,box.checked?'yes':'no')
 }
 const entries=all('article h2'),toc=all('#right a[href^="#"]')
 function refresh(){
  const h=root.scrollHeight-innerHeight
  $('#progress').style.width=(h?100*scrollY/h:0)+'%'
  const selected=entries.filter(a=>a.getBoundingClientRect().top<=128).at(-1)||entries[0]
  toc.forEach(a=>a.classList.toggle('selected',a.hash==='#'+selected?.id))
 }
 const last=Number(get(uri+':scroll'))
 if(last&&!location.hash&&history.scrollRestoration==='auto'){
  document.fonts.ready.then(()=>{if(!scrollY&&!location.hash)scrollTo(0,last)})
 }
 const remember=()=>put(uri+':scroll',Math.round(scrollY))
 window.addEventListener('pagehide',remember)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()})
 window.addEventListener('scroll',refresh,{passive:true});refresh()
 window.addEventListener('DOMContentLoaded',async()=>{
  if(window.mermaid){
   const diagrams=all('pre.mermaid').map(node=>[node,node.textContent])
   let rendering=false
   async function draw(){
    if(rendering)return
    rendering=true
    try{
     let theme
     do{
      theme=root.dataset.theme
      mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:theme==='dark'?'dark':'neutral',flowchart:{useMaxWidth:true}})
      for(const [node,source] of diagrams){node.removeAttribute('data-processed');node.textContent=source}
      await mermaid.run({nodes:diagrams.map(([node])=>node)})
     }while(theme!==root.dataset.theme)
    }finally{rendering=false}
   }
   new MutationObserver(draw).observe(root,{attributes:true,attributeFilter:['data-theme']})
   await draw()
  }
  refresh()
 })
}
