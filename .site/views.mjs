import {esc} from './convert.mjs'
import {art} from './art.mjs'

const notes={
 '3-db':['Модели данных, ER-диаграммы и реляционная алгебра','Как описать предметную область, перенести связи между объектами в таблицы и выполнять операции над отношениями.'],
 '3-math':['Кратные интегралы, формула Стокса и теория поля','Как вычислять интегралы по областям, кривым и поверхностям и как связаны циркуляция и поток векторного поля.'],
 '3-oop':['Принципы проектирования, паттерны и архитектура','Как распределять обязанности между объектами, выбирать паттерны и разделять приложение на модули. Примеры на C# и .NET.'],
 '3-prob':['События, случайные величины и распределения','От подсчёта исходов и формулы Байеса до совместных распределений и условного математического ожидания.'],
 '3-ai':['Локальные модели, агенты и управление контекстом','Как встроить ИИ в работу разработчика, выбрать локальную модель и поставить агенту задачу по спецификации.'],
}
const profiles={
  "3-ai": {
    "Курс": "Курс от Avito",
    "Конспекты": "Конспекты составлены по презентациям Avito. Разобраны локальные модели, работа с контекстом и постановка задач агентам по спецификации.",
    "Оценка": "8",
    "Сложность": "3"
  },
  "3-db": {
    "Лектор": "Маятин Александр Владимирович",
    "Практика": "Родикова Лилиана Сергеевна",
    "Конспекты": "Конспекты составлены по всем лекциям нашего года. Определения и примеры дополнены по записям прошлых лет.",
    "Рубежная № 2": "Для подготовки собраны 40 вопросов с рубежки 2025 года. На нашей рубежке вопросы полностью совпали с этим списком.",
    "Оценка": "8",
    "Сложность": "5"
  },
  "3-math": {
    "Лекции и практика": "Гончар Лариса Исхаковна",
    "Конспекты": "Конспекты составлены по всем лекциям нашего года. Доказательства и решения задач приведены в порядке разбора на занятиях. Промежуточные вычисления восстановлены по фотографиям доски.",
    "Оценка": "6",
    "Сложность": "7"
  },
  "3-oop": {
    "Лектор": "Макаревич Роман Дмитриевич",
    "Практика": "Бутенко Олег Романович",
    "Оценка": "8",
    "Сложность": "7",
    "Почему 7 из 10": "Оценка сложности повышена до 7 из 10 из-за четвёртой лабораторной работы."
  },
  "3-prob": {
    "Лекции и практика": "Блаженов Алексей Викторович",
    "Конспекты": "Конспекты составлены по всем лекциям нашего года. Дополнительные материалы взяты из конспектов прошлых лет. При расхождениях приоритет отдан объяснениям текущего курса.",
    "Экзамен": "В списке 50 вопросов. Отметки о подготовке сохраняются в этом браузере.",
    "Оценка": "7",
    "Сложность": "8"
  }
}
export function library(pages,asset){
 const covers={}
 const entries=pages.map(p=>{
  const id=p.url.slice(0,-5), k=p.course.kind
  covers[k]??=art(k)
  const numbered=p.toc?.some(h=>/^\d+\.\s/.test(h.title))
  const toc=(p.toc||[]).map(({id,title},i)=>{
   const prefix=title.match(/^(\d+)\.\s+/)
   const no=prefix?prefix[1].padStart(2,'0'):numbered?'':String(i+1).padStart(2,'0')
   return {id,no,title:title.slice(prefix?.[0].length||0)}
  })
  const date=p.raw.match(/^дата:\s*(\d{4}-\d\d-\d\d)/m)?.[1]
  const aliases=Object.fromEntries([...p.sections].filter(([key,id])=>key!==id))
  const format=p.textbook?'textbook':p.cards?'cards':p.html?'html':p.questions.length?'questions':'markdown'
  return {id,k,courseKey:p.course.key,format,rk:p.rk,revision:p.revision,aliases:Object.keys(aliases).length?aliases:undefined,sem:p.course.sem.split(' ')[0],c:p.course.name,n:p.num,section:p.section,
   title:p.title,h:p.heading||p.title,toc,date,questions:p.questions,interactive:p.html,
   textbook:p.textbook||undefined,anchors:p.anchors,parents:p.parents,offline:p.textbook?id+'-offline.html':undefined,
   src:asset(p.frame||(p.html?p.url:id+'.js'))}
 })
 return {entries,covers,profiles,notes,diagram:asset('mermaid.min.js')}
}

export function render(asset,courses,course,page){
 const title=page?.title||course?.name||'Разработка ПО / Software Engineering'
 const route=page?page.url.slice(0,-5):course?'course-'+course.key:''
 const links=course?course.sections.flatMap(s=>s.items):courses
 const fallback=page?.textbook?'<a href="'+page.frame+'">Открыть автономный учебник</a>':page?page.body:links.map(item=>`<p><a href="${item.url}">${esc(item.title||item.name)}</a></p>`).join('')
 return `<!doctype html><html lang="ru" id="top" data-dark="true"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · SaintVenor / Конспекты ИТМО</title>
<link rel="icon" href="mark.svg">
<link rel="stylesheet" href="${asset('katex.min.css')}">
<link rel="stylesheet" href="${asset('style.css')}">
</head><body data-route="${route}">
<header></header><div id="home"></div>
<div id="shell"><aside id="tree"></aside><main id="reader" tabindex="-1"><noscript><article><h1>${esc(title)}</h1>${fallback}</article></noscript></main><aside id="toc"></aside></div>
<div id="veil"></div><div id="rail"></div><dialog id="modal"></dialog>
<script src="${asset('search.js')}" defer></script>
<script src="${asset('library.js')}" defer></script>
<script src="${asset('app.js')}" defer></script></body></html>`
}
