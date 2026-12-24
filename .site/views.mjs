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
const card=(kind,title,sub,url,exam=false)=>`<a class="card ${kind}" data-type="${exam?'exam':'lecture'}" href="${url}"><div class="cover">${art(kind)}</div><div class="caption"><div><h2>${esc(title)}</h2><span>${esc(sub)}</span></div>${icon('arrow')}</div></a>`
const lessonLabel=p=>p.exam?'Экзамен':p.num?'Лекция '+p.num:'Лекция'
function home(courses){
 return `<main class="home">${Array.from(new Set(courses.map(c=>c.sem))).reverse().map(sem=>{
  const group=courses.filter(c=>c.sem===sem), exams=group.flatMap(c=>c.exams)
  return `<section><div class="intro"><div><p class="eyebrow">Программная инженерия</p><h1>${sem.toLowerCase()}</h1></div>
  ${exams.length&&group.some(c=>c.notes.length)?'<div class="tabs"><button class="on" data-show="all">Все</button><button data-show="lecture">Лекции</button><button data-show="exam">Экзамены</button></div>':''}</div>
  <div class="cards">${group.filter(c=>c.notes.length).map(c=>card(c.kind,c.name,c.notes.length+' '+plural(c.notes.length),c.url)).join('')}${exams.map(p=>card('exam',p.title,p.course.name,p.url,true)).join('')}</div></section>`
 }).join('')}</main>`
}
const plural=n=>n%100>=11&&n%100<=14?'конспектов':n%10===1?'конспект':n%10>=2&&n%10<=4?'конспекта':'конспектов'
function courseView(c){
 return `<main class="overview"><a class="crumb" href="index.html">${icon('back')} ${c.sem.toLowerCase()}</a>
 <div class="banner ${c.kind}"><h1>${esc(c.name)}</h1>${art(c.kind)}</div><a id="resume" hidden></a>
 ${['notes','exams'].map(k=>c[k].length?`<h2>${k==='notes'?'Лекции':'Экзамен'}</h2>${c[k].map(p=>`<a class="row" href="${p.url}">${p.num?'<small>'+p.num+'</small>':''}<span>${esc(p.title)}</span>${icon('arrow')}</a>`).join('')}`:'').join('')}</main>`
}
function reader(p,courses){
 const c=p.course,seq=p.exam?c.exams:c.notes,i=seq.indexOf(p)
 const jump=(n,label)=>n?`<a href="${n.url}"><small>${label}</small>${esc(n.title)}</a>`:'<span></span>'
 return `<div class="shade"></div><div class="layout">
 <aside id="left"><a class="crumb" href="index.html">${icon('back')} ${c.sem.toLowerCase()}</a>${courses.filter(other=>other.sem===c.sem).map(other=>`<details ${c===other?'open':''}><summary>${esc(other.name)}</summary>
 ${[...other.notes,...other.exams].map(n=>`<a class="leaf ${n===p?'current':''}" href="${n.url}"><small>${n.num||'•'}</small><span>${esc(n.title)}</span></a>`).join('')}</details>`).join('')}</aside>
 <main class="paper"><div class="trail"><a href="${c.url}">${esc(c.name)}</a> / ${lessonLabel(p)}</div>
 <article><h1>${esc(p.heading)}</h1>${p.body}</article><div class="next">${jump(seq[i-1],'← Назад')}${jump(seq[i+1],'Далее →')}</div></main>
 <aside id="right"><h3>На этой странице</h3>${p.toc.map(t=>`<a href="#${t.id}">${esc(t.title)}</a>`).join('')||'<a href="#top">К началу</a>'}
 <a class="source" href="${p.url.replace('.html','.md')}" download="${esc(p.name)}.md">${icon('download')}Скачать Markdown</a></aside></div>
 <dialog id="zoom">${control('closeZoom','Закрыть',icon('close'))}<img alt=""></dialog>`
}
export function render(courses,course=null,page=null){
 const title=page?.title||course?.name||'Программная инженерия'
 return `<!DOCTYPE html><html lang="ru" id="top"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Конспекты ИТМО</title>
 <link rel="icon" href="mark.svg"><script>try{document.documentElement.dataset.theme=localStorage.getItem('itmo:theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch{}</script>
 ${page?'<link rel="stylesheet" href="katex.min.css">':''}<link rel="stylesheet" href="style.css"></head>
 <body class="${page?'reading':''}" data-course="${course?.key||''}">
 <header><nav>${page?control('tree','Список лекций',icon('tree')):''}<a class="logo" href="index.html"><img src="mark.svg" alt="" width="34" height="34"><b>Конспекты <span>ИТМО</span></b></a>
 <button id="find">${icon('search')}<span>Поиск по конспектам</span><kbd>Ctrl K</kbd></button>
 <div class="tools">${page?control('font','Размер текста','Аа'):'<a class="tool github" aria-label="GitHub" href="'+repo+'">'+icon('git')+' GitHub</a>'}
 ${control('theme','Сменить тему',icon('moon')+icon('sun'))}${page?control('toc','Оглавление',icon('toc')):''}</div></nav><div id="progress"></div></header>
 ${page?reader(page,courses):course?courseView(course):home(courses)}
 ${page?'':`<footer><span>Записи студента ИТМО · Подготовлены с помощью ИИ</span><a href="${repo}">Исходники на GitHub ↗</a></footer>`}
 <dialog id="search"><form method="dialog">${icon('search')}<input type="search" aria-label="Поиск" placeholder="Тема, термин или фраза" autofocus><button aria-label="Закрыть">${icon('close')}</button></form><div id="results"></div></dialog>
 <script src="search.js" defer></script><script src="app.js" defer></script>${page?.body.includes('class="mermaid"')?'<script defer src="mermaid.min.js"></script>':''}</body></html>`
}
