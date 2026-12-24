import {art} from './art.mjs'
import {esc} from './convert.mjs'
const repo='https://github.com/SaintVenor/ITMO-Software-Engineering'
const shapes={
 search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
 moon:'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 tree:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
 toc:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 git:'<path d="M9 21v-3c-3.5 1-3.5-2-5-2.5M15 21v-3.5c0-1-.3-1.6-.8-2 3-.3 6-1.4 6-6a4.8 4.8 0 0 0-1.3-3.2c.2-1 .2-2-.2-3.2-1.4 0-2.9.9-3.7 1.4a12 12 0 0 0-6 0C8 3.9 6.7 3.2 5.3 3c-.4 1.3-.4 2.4-.2 3.3A4.8 4.8 0 0 0 3.8 9.5c0 4.6 3 5.7 6 6-.5.4-.8 1.1-.8 2"/>'
}
const icon=k=>`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${shapes[k]}</svg>`
const control=(id,title,content)=>`<button class="tool" id="${id}" aria-label="${title}" title="${title}">${content}</button>`
const pictograms={
 db:'<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 4 16 4 16 0v-13M4 12c0 4 16 4 16 0"/>',
 math:'<path d="M2 14h20M9 3v18M3 19C13 19 10 5 21 5"/>',
 oop:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',
 prob:'<path d="M2 19h20M2 16c7 0 5-12 10-12s3 12 10 12M12 9v1m0 3v1"/>',
 ai:'<circle cx="12" cy="4" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="12" cy="20" r="2"/><path d="m6 10 5-5m2 0 5 5M6 14l5 5m2 0 5-5M7 12h10M12 6v12"/>',
 fold:'<path d="m9 6 6 6-6 6"/>',
 folder:'<path d="M2 7V5a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 9h20"/>',
 doc:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"/>',
 expand:'<path d="m7 8 5-5 5 5m-10 8 5 5 5-5"/>',
 interactive:'<path d="M9 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-5M14 3h7v7M10 14 21 3"/>'
}
Object.assign(shapes,pictograms)
const plural=(n,a,b,c)=>n+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c)
const label=p=>p.section==='Лекции'?'Лекция'+(p.num?' '+p.num:''):p.section
const chevron=`<span class="chevron">${icon('fold')}</span>`
const branch=(cls,id,title,body,open)=>`<details class="${cls}" data-id="${id}" ${open?'open':''}><summary>${chevron}${title}</summary><div class="branch">${body}</div></details>`
function tree(courses,selected,page){
 const file=p=>`<a class="leaf${p===page?' current':''}" href="${p.url}" ${p===page?'aria-current="page"':''}>
 <small>${p.num||icon(p.html?'interactive':'doc')}</small><span>${esc(p.title)}</span>${p.html?'<em>Интерактив</em>':''}</a>`
 function course(c){
  const sections=c.sections.filter(s=>s.items.length)
  const rows=sections.map(s=>branch('part',c.key+'-'+s.id,
   `${icon('folder')}<span>${s.name}</span><small>${s.items.length}</small>`,
   s.items.map(file).join(''),page?page.section===s.name&&selected===c:selected===c)).join('')
  const desc=sections.map(s=>s.name==='Лекции'?plural(s.items.length,'лекция','лекции','лекций'):s.name==='Рубежки'?plural(s.items.length,'рубежка','рубежки','рубежек'):'Экзамен').join(' · ')
  return branch('subject '+c.kind,c.key,
   `<span class="symbol">${icon(c.kind)}</span><span class="subject-name">${esc(c.name)}</span><small>${desc}</small>`,
   rows,selected===c)
 }
 const sems=[...new Set(courses.map(c=>c.sem))].sort((a,b)=>parseInt(b)-parseInt(a))
 return sems.map((sem,i)=>{
  const group=courses.filter(c=>c.sem===sem)
  return branch('semester','sem-'+parseInt(sem),`<span>${sem.toLowerCase()}</span><small>${plural(group.length,'предмет','предмета','предметов')}</small>`,group.map(course).join(''),selected?selected.sem===sem:i===0)
 }).join('')
}
function home(courses,selected){
 return `<main class="home">
 <div class="mast"><div><p class="eyebrow">Конспекты по семестрам</p><h1>Программная инженерия</h1></div>${art('math')}</div>
 <div class="toolbar"><a id="resume" hidden></a><button id="bulk">${icon('expand')}<span>Развернуть всё</span></button></div>
 <div class="catalog">${tree(courses,selected)}</div></main>`
}

function reader(p,courses){
 const c=p.course,seq=c.sections.find(s=>s.name===p.section).items,i=seq.indexOf(p)
 const jump=(n,label)=>n?`<a href="${n.url}"><small>${label}</small>${esc(n.title)}</a>`:'<span></span>'
 return `<div class="shade"></div><div class="layout">
 <aside id="left"><a class="crumb" href="index.html">${icon('back')} Все предметы</a>${tree(courses,c,p)}</aside>
 <main class="paper"><div class="trail"><a href="${c.url}">${esc(c.name)}</a> / ${label(p)}</div>
 <article><h1>${esc(p.heading)}</h1>${p.body}</article><div class="next">${jump(seq[i-1],'← Назад')}${jump(seq[i+1],'Далее →')}</div></main>
 <aside id="right"><h3>На этой странице</h3>${p.toc.map(t=>`<a href="#${t.id}">${esc(t.title)}</a>`).join('')||'<a href="#top">К началу</a>'}
 <a class="source" href="${p.url.replace('.html','.md')}" download="${esc(p.name)}.md">${icon('download')}Скачать Markdown</a></aside></div>
 <dialog id="zoom">${control('closeZoom','Закрыть',icon('close'))}<img alt=""></dialog>`
}
export function render(asset,courses,course=null,page=null){
 const title=page?.title||course?.name||'Программная инженерия'
 return `<!DOCTYPE html><html lang="ru" id="top"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Конспекты ИТМО</title>
 <link rel="icon" href="mark.svg"><script>try{document.documentElement.dataset.theme=localStorage.getItem('itmo:theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch{}</script>
 ${page?`<link rel="stylesheet" href="${asset('katex.min.css')}">`:''}<link rel="stylesheet" href="${asset('style.css')}"></head>
 <body class="${page?'reading':''}" data-course="${course?.key||''}">
 <header><nav>${page?control('tree','Дерево предметов',icon('tree')):''}<a class="logo" href="index.html"><img src="mark.svg" alt="" width="34" height="34"><b>Конспекты <span>ИТМО</span></b></a>
 <button id="find" aria-label="Поиск по конспектам">${icon('search')}<span>Поиск по конспектам</span><kbd>Ctrl K</kbd></button>
 <div class="tools">${page?control('font','Размер текста','Аа'):'<a class="tool github" aria-label="GitHub" href="'+repo+'">'+icon('git')+' GitHub</a>'}
 ${control('theme','Сменить тему',icon('moon')+icon('sun'))}${page?control('toc','Оглавление',icon('toc')):''}</div></nav><div id="progress"></div></header>
 ${page?reader(page,courses):home(courses,course)}
 ${page?'':`<footer><span>Записи студента ИТМО · Подготовлены с помощью ИИ</span><a href="${repo}">Исходники на GitHub ↗</a></footer>`}
 <dialog id="search"><form method="dialog">${icon('search')}<input type="search" aria-label="Поиск" placeholder="Тема, термин или фраза" autofocus><button aria-label="Закрыть">${icon('close')}</button></form><div id="results"></div></dialog>
 <script src="${asset('search.js')}" defer></script><script src="${asset('app.js')}" defer></script>${page?.body.includes('class="mermaid"')?`<script defer src="${asset('mermaid.min.js')}"></script>`:''}</body></html>`
}
