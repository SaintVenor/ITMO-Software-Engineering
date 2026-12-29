import {render,library} from './views.mjs'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {basename,dirname,join,extname,resolve,relative,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
import {convert,stats,esc,anchor} from './convert.mjs'
import {execFileSync} from 'node:child_process'
const previewAt=process.argv.indexOf('--preview-textbooks')
const sampleFile=previewAt<0?null:resolve(process.argv[previewAt+1]||'')
process.chdir(dirname(fileURLToPath(import.meta.url)))
// Published IDs are permanent. --ids prints current source keys for reviewing edits.
const inspect=process.argv.includes('--ids')
const preview=process.argv.includes('--next-ids')
// During publication only the proposed public files may supply IDs.
const planned=process.argv.includes('--plan')
if(planned&&(!preview||inspect))throw Error('--plan требует --next-ids')
const plan=planned?JSON.parse(fs.readFileSync(0,'utf8')):null
const registry=inspect?[]:planned?plan.registry:JSON.parse(fs.readFileSync('ids.json','utf8'))
const locked=new Map(), reserved=new Set()
for(const item of registry){
 if(!/^\d+-[a-z0-9]+-[a-z0-9.-]+$/.test(item.id)||reserved.has(item.id)||locked.has(item.path))
  throw Error('Некорректный или повторный ID: '+item.id)
 reserved.add(item.id)
 locked.set(item.path,item)
}
function bindings(rows=[]){
 const map=new Map(), ids=new Set()
 for(const row of rows){
  const [id,key]=typeof row==='string'?[row,row]:row
  if(![id,key].every(x=>typeof x==='string'&&/^[\p{L}\d-]+$/u.test(x))||map.has(key)||ids.has(id))
   throw Error('Некорректное или неоднозначное соответствие: '+row)
  map.set(key,id)
  ids.add(id)
 }
 return map
}
// Explicit, private mounts for integration tests. Never mix them into Pages dist.
const samples=new Map()
let dist='dist'
if(sampleFile){
 if(inspect||preview||!process.argv[previewAt+1])throw Error('Для --preview-textbooks нужен отдельный JSON')
 const dir=fs.realpathSync(dirname(sampleFile))
 const rel=relative(resolve('..'),dir)
 if(!isAbsolute(rel)&&!rel.startsWith('..\\')&&!rel.startsWith('../')&&rel!=='..')throw Error('Укажите папку вне ITMO')
 const rows=JSON.parse(fs.readFileSync(sampleFile,'utf8'))
 if(!Array.isArray(rows)||!rows.length)throw Error('Нужен список учебников')
 for(const {path,source} of rows){
  if(!/^\d+ Семестр\/[^/\\]+\/(Экзамен|Рубежки)\/[^/\\]+\.html$/.test(path)||samples.has(path)||
     typeof source!=='string'||!source.endsWith('.html'))throw Error('Проверьте путь учебника '+path)
  samples.set(path,resolve(dir,source))
 }
 dist=fs.mkdtempSync(join(dir,'preview-'))
 console.log('PREVIEW '+dist)
}
if(!inspect&&!preview)fs.mkdirSync(dist,{recursive:true})
const emit=(k,s)=>fs.writeFileSync(join(dist,k),s)
function cp(s,k){
 if(inspect||preview)return
 if(fs.statSync(s).isDirectory()){
  fs.mkdirSync(join(dist,k),{recursive:true})
  for(const name of fs.readdirSync(s))cp(join(s,name),join(k,name))
 }else fs.copyFileSync(s,join(dist,k))
}
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
const list=planned?[...Object.keys(plan.notes),...plan.images]:execFileSync('git',['-C','..','ls-files','-z'],{encoding:'utf8'}).split('\0')
const probabilityExam='3 Семестр/Теория вероятности/Экзамен/Теория вероятностей. Подготовка к экзамену.html'
const previewExam=process.argv.includes('--preview-probability-exam')
if(previewExam){
 if(inspect||preview)throw Error('Для реестра используйте список публичных материалов')
 if(!list.includes(probabilityExam))list.push(probabilityExam)
}
for(const path of samples.keys()){
 if(list.includes(path)||path===probabilityExam)throw Error('Занятый путь '+path)
 list.push(path)
}
function textbookInfo(raw,path){
 const m=raw.match(/<script type="application\/json" id="itmo-textbook">([^\n]+)<\/script>/)
 if(!m){
  if(samples.has(path)||raw.includes('id="itmo-textbook"'))throw Error('Нет описания учебника '+path)
  return null
 }
 const info=JSON.parse(m[1])
 const fail=()=>{throw Error('Проверьте манифест учебника: '+path)}
 if(info.version!==1||typeof info.id!=='string'||!/^[a-z][a-z0-9-]*$/.test(info.id)||
    !Number.isInteger(info.first)||info.first<1||!Array.isArray(info.chapters)||
    !Array.isArray(info.tickets)||!info.tickets.length||!Number.isInteger(info.topics)||
    info.topics<1||info.topics>info.tickets.length)fail()
 if(!samples.has(path)&&info.id==='kotovedenie-demo')throw Error('Демонстрация только для локального просмотра')
 const parts=[],questions=[],anchors=[],parents={}
 const actual=[...raw.matchAll(/<section id="([^"]+)" data-n="(\d+)">/g)].map(m=>m[1])
 const settings=JSON.parse(raw.match(/^const book=(.+)$/m)?.[1]||'{}')
 const bank=JSON.parse(raw.match(/^const bankData=(.+)$/m)?.[1]||'{}')
 const probability=path===probabilityExam
 if(probability!==(info.id==='probability-exam'))fail()
 if(settings.key!==(probability?'tv10-':'study-'+info.id+'-')||settings.firstTicket!==info.first||
    Object.keys(bank).length!==(settings.practice?info.tickets.length:0))fail()
 for(const [i,{id,title,sections}] of info.chapters.entries()){
  if(id!=='ch'+(i+1)||!Number.isInteger(sections)||sections<0||sections>raw.length/10)fail()
  parts.push([id,title,'heading',null])
  anchors.push(id)
  for(let j=1;j<=sections;j++)anchors.push(id+'s'+j)
 }
 for(const [i,{id,title,extras}] of info.tickets.entries()){
  if(!/^q(?:[1-9]\d*|-[a-z0-9-]+)$/.test(id)||!Array.isArray(extras)||
     !!extras.length!==settings.practice||JSON.stringify(extras)!==JSON.stringify((bank[i+1]||[]).map(q=>q.id)))fail()
  parts.push([id,title,'question',info.first+i])
  questions.push(id,...extras)
  anchors.push(id,...extras)
  if(extras.length)anchors.push('bank-'+(i+1))
  for(const extra of extras){
   if(!/^extra-[a-z0-9-]+$/.test(extra))fail()
   parents[extra]=id
  }
 }
 // Written tasks are reading destinations. Only oral cards and extras have ratings.
 if(info.tasks!==undefined){
  if(!Array.isArray(info.tasks)||!info.tasks.length)fail()
  for(const [i,task] of info.tasks.entries()){
   if(task?.id!=='task-'+(i+1))fail()
   parts.push([task.id,task.title,'heading',null])
   anchors.push(task.id)
  }
  for(const [,id,n] of raw.matchAll(/<h3 id="(task-([1-9]\d*)s[1-9]\d*)">/g)){
   if(+n>info.tasks.length)fail()
   anchors.push(id)
  }
 }
 for(let i=1;i<=info.topics;i++)anchors.push('topic-'+i)
 if(new Set(anchors).size!==anchors.length||parts.some((p,i)=>p[0]!==actual[i]||typeof p[1]!=='string'||!p[1].trim())||
    parts.length!==actual.length)fail()
 return {id:probability?'3-prob-exam-textbook':'book-'+info.id,parts,questions,anchors,parents}
}
const names={'Базы данных':'db','Математический анализ':'math','ООП':'oop','Теория вероятности':'prob','Технологии ИИ':'ai'}
// The section order is shared by the directory and the reader.
const sections=[['Лекции','lectures',''],['Экзамен','exam','exam-'],['Рубежки','rk','rk-']]
const courses=[],pages=[],assets=new Map()
for(const path of list.sort()){
 const [sem,name,section,file,image]=path.split('/')
 if(!/^\d+ Семестр$/.test(sem)||!file)continue
 const kind=Object.hasOwn(names,name)?names[name]:null
 const key=sem.split(' ')[0]+'-'+(kind||hash(name))
 const source=samples.get(path)||'../'+path
 if(section==='Картинки'&&image&&['Лекции','Экзамен'].includes(file)){
  const url='fig-'+hash(path)+extname(image)
  cp(source,url);assets.set(key+'/'+image,url);continue
 }
 const spec=sections.find(([name])=>name===section)
 if(!spec||!/\.(md|html)$/.test(file)||image)continue
 let course=courses.find(c=>c.key===key)
 if(!course){
  course={sem,name,key,kind:kind||'folder',url:key+'.html',sections:sections.map(([name,id])=>({name,id,items:[]}))}
  courses.push(course)
 }else if(course.name!==name)throw Error('Повтор ключа предмета: '+key)
 const html=file.endsWith('.html'),title=basename(file,extname(file))
 const num=section==='Лекции'?title.match(/^Л([\d.]+(?:-Л\d+)?)\.\s/)?.[1]:null
 const rk=section==='Рубежки'?title.match(/^РК(\d+)\./)?.[1]:null
 const natural=key+'-'+spec[2]+(num?.replace('Л','')||rk||hash(title))
 const item=locked.get(path)
 locked.delete(path)
 if(!preview&&!inspect&&!html&&!item)throw Error('Материал не зарегистрирован в ids.json: '+path)
 const htmlText=html&&!planned?fs.readFileSync(source,'utf8').replace(/^\uFEFF/,''):null
 const info=htmlText&&textbookInfo(htmlText,path)
 const textbook=!!info||path===probabilityExam
 const id=item?.id??info?.id??(textbook?'3-prob-exam-textbook':natural)
 if(!item&&reserved.has(id))throw Error('ID уже закреплён в ids.json: '+id+' → '+path)
 const url=id+'.html'
 if(pages.some(p=>p.url===url))throw Error('Нужен уникальный адрес: '+path)
 // In the vault a Git filter converts private practice links for publication.
 // Preview the exam against the indexed public Markdown, including downloads.
 const publicText=(previewExam||sampleFile)&&!html?execFileSync('git',['-C','..','show',':'+path],{maxBuffer:16777216}):null
 const p={id,path,natural,sections:bindings(item?.sections),checks:bindings(item?.questions),name:title,course,url,html,textbook,section,num:num?.replace('-Л','–'),title:title.replace(/^Л[\d.]+(?:-Л\d+)?\.\s/,''),raw:(planned?plan.notes[path]:htmlText??publicText?.toString('utf8')??fs.readFileSync(source,'utf8')).replace(/^\uFEFF/,''),source}
 p.rk=rk||undefined
 if(info)Object.assign(p,info,{revision:hash(htmlText),frame:id+'-offline.html'})
 pages.push(p)
 course.sections.find(s=>s.name===section).items.push(p)
 if(textbook)cp(source,id+'-offline.html')
 else if(html)cp(source,url)
 else if(publicText)emit(url.replace('.html','.md'),publicText)
 else cp(source,url.replace('.html','.md'))
}
if(locked.size)throw Error('Обновите пути в ids.json: '+[...locked.keys()].join(', '))
for(const c of courses)for(const section of c.sections){
 section.items.sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true}))
}
if(!pages.length)throw Error('Нет публичных заметок')
// Reserve space for lazy SVGs before scrolling to a saved section.
const sizes=new Map()
if(!inspect&&!preview)for(const url of assets.values()){
 if(!url.endsWith('.svg'))continue
 const svg=fs.readFileSync(join(dist,url),'utf8').match(/<svg\b[^>]*>/)?.[0]||''
 const box=svg.match(/viewBox=["']([^"']+)["']/)?.[1].split(/[\s,]+/).map(Number)
 const w=Number(svg.match(/\bwidth=["']([\d.]+)["']/)?.[1])||box?.[2]
 const h=Number(svg.match(/\bheight=["']([\d.]+)["']/)?.[1])||box?.[3]
 if(w>0&&h>0)sizes.set(url,' width="'+Math.round(w)+'" height="'+Math.round(h)+'"')
}
for(const p of pages)if(!p.html){
 convert(p,pages,assets)
 p.body=p.body.replace(/<img loading="lazy" src="([^"]+)"/g,(tag,url)=>tag+(sizes.get(url)||''))
 // Question identity excludes the displayed ordinal and surrounding whitespace.
 const seen=new Map(),seenKeys=new Set()
 p.questions=[]
 p.body=p.body.replace(/<li class="question"><label><input ([^>]+)><span>(.*?)<\/span><\/label><\/li>/gs,
  (row,attrs,label)=>{
   const base=hash(label.replace(/^\s*\d+[.)]\s*/,'').replace(/\s+/g,' ').trim())
   const occurrence=(seen.get(base)||0)+1
   seen.set(base,occurrence)
   const key=occurrence===1?base:base+'-'+occurrence
   seenKeys.add(key)
   const id=p.checks.get(key)??key
   p.questions.push(id)
   p.parts.push(['question-'+id,label.replace(/<[^>]*>/g,''),'question'])
   return row.replace('<li ','<li id="question-'+id+'" ').replace('<input ','<input data-question="'+id+'" ')
  })
 p.questionKeys=seenKeys
 const headings=p.headingIds
 const targets=[...headings,...p.questions.map(id=>'question-'+id)]
 for(const [key,id] of p.sections){
  if(key!==id&&targets.includes(key))throw Error('Неоднозначный якорь: '+key+' в '+p.path)
 }
 if(new Set(targets).size!==targets.length)throw Error('Повтор ID в '+p.path)
 for(const [map,actual] of [[p.sections,p.sectionKeys],[p.checks,seenKeys]]){
  if(!inspect&&!preview&&actual.size>map.size)throw Error('Новые ключи отсутствуют в ids.json: '+p.path)
  for(const key of map.keys())if(!actual.has(key))throw Error('Исчез ключ '+key+' в '+p.path+'. Сверьте ids.json с node .site/build.mjs --ids')
 }
 p.revision=hash(p.body)
}
if(inspect||preview){
 // Keep previously assigned IDs when adding new pages or sections to the registry.
 function keys(set,map){
  // A reorder alone should produce no registry diff.
  const result=Array.from(map,([key,id])=>key===id?key:[id,key])
  for(const key of set)if(!map.has(key))result.push(key)
  return result
 }
 const rows=pages.filter(p=>!p.html).map(p=>({
  id:p.id,path:p.path,sections:keys(p.sectionKeys,p.sections),questions:keys(p.questionKeys,p.checks)
 }))
 console.log(JSON.stringify(rows,null,2))
}else emitSite()

function emitSite(){
 console.log(courses.length,pages.length,stats)
 for(const name of ['app.js','style.css','mark.svg'])cp(name,name)
 for(const family of ['onest','golos-text']){
  for(const subset of ['latin','cyrillic'])cp('node_modules/@fontsource-variable/'+family+'/files/'+family+'-'+subset+'-wght-normal.woff2',family+'-'+subset+'.woff2')
  cp('node_modules/@fontsource-variable/'+family+'/LICENSE',family+'-LICENSE.txt')
 }
 cp('node_modules/katex/dist/katex.min.css','katex.min.css')
 cp('node_modules/katex/dist/fonts','fonts')
 cp('node_modules/mermaid/dist/mermaid.min.js','mermaid.min.js')
 // Only public question titles from the standalone database reader belong in the index.
 for(const p of pages)if(p.html&&!p.textbook&&p.id==='3-db-rk-2'){
  const data=p.raw.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)
  if(!data)throw Error('Нет данных прежней РК2 БД: '+p.path)
  p.cards=true
  p.parts=JSON.parse(data[1]).cards.map(c=>['card-'+c.id,c.q,c.v?'question':'extra',c.n])
 }
 for(const p of pages)if(p.textbook&&!p.frame){
  p.parts=[...p.raw.matchAll(/<section id="((?:ch|q)\d+)" data-n="(\d+)">[\s\S]*?<h2>(.*?)<\/h2>/gs)]
   .map(([,id,n,title])=>[id,title.replace(/<[^>]*>/g,''),id.startsWith('q')?'question':'heading',id.startsWith('q')?Number(n):null])
  p.questions=p.parts.filter(([, ,kind])=>kind==='question').map(([id])=>id)
  p.anchors=p.parts.map(([id])=>id)
  const expected=[...Array.from({length:12},(_,i)=>'ch'+(i+1)),...Array.from({length:50},(_,i)=>'q'+(i+1))]
  if(expected.join()!==p.anchors.join())throw Error('Сверьте ID глав и билетов учебника')
  // The downloaded file and the embedded reader share the same bytes.
  const bank=JSON.parse(p.raw.match(/^const bankData=(.+)$/m)?.[1]||'{}')
  const ids=Object.values(bank).flat().map(row=>row.id)
  if(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!/^extra-\d+-\d+$/.test(id)))
   throw Error('Проверьте постоянные ID дополнительных вопросов')
  p.questions.push(...ids)
  p.anchors.push(...ids,...p.questions.filter(id=>id.startsWith('q')).map(id=>'bank-'+id.slice(1)),
   ...[...p.raw.matchAll(/<h3 id="(ch\d+s\d+)"/g)].map(m=>m[1]),
   ...Array.from({length:12},(_,i)=>'topic-'+(i+1)))
  p.frame=p.id+'-offline.html'
 }
 emit('search.js','window.catalog='+JSON.stringify(pages.map(p=>[p.title,p.course.name,p.url,p.parts||[],p.num?'Лекция '+p.num:p.section]))+';')
 // Keep stable paths for cached documents and revalidate changed assets in new ones.
 const assetsByName=new Map()
 function asset(name){
  if(!assetsByName.has(name))assetsByName.set(name,name+'?v='+hash(fs.readFileSync(join(dist,name))))
  return assetsByName.get(name)
 }
 // Load rendered notes on demand. Keep the original HTML and Markdown URLs.
 for(const p of pages)if(!p.html){
  const id=p.url.slice(0,-5)
  emit(id+'.js','window.noteBodies['+JSON.stringify(id)+']='+JSON.stringify(p.body)+';')
 }
 const data=library(pages,asset)
 const emulator=process.argv.includes('--emulator')
 const config=emulator?{projectId:'demo-itmo',apiKey:'demo-itmo',authDomain:'demo-itmo.firebaseapp.com',appId:'demo-itmo'}:
  sampleFile?{}:JSON.parse(fs.readFileSync('firebase-web.json','utf8'))
 if(Object.keys(config).length){
  if(!['apiKey','authDomain','projectId','appId'].every(k=>typeof config[k]==='string'&&config[k])||
     Object.keys(config).some(k=>!['apiKey','authDomain','projectId','appId'].includes(k)))
   throw Error('Проверьте публичные поля firebase-web.json')
  createRequire(import.meta.url)('esbuild').buildSync({absWorkingDir:process.cwd(),entryPoints:['cloud.mjs'],bundle:true,minify:true,format:'esm',target:'es2022',outfile:join(dist,'cloud.js')})
  data.cloud={config,emulator,src:asset('cloud.js')}
 }
 emit('library.js','window.library='+JSON.stringify(data)+';')
 emit('index.html',render(asset,courses))
 for(const c of courses)emit(c.url,render(asset,courses,c))
 for(const p of pages)if(!p.html||p.textbook){
  const shell=render(asset,courses,p.course,p)
  emit(p.url,shell)
  // README links are derived from the current filename.
  if(p.natural!==p.id){
   if(pages.some(other=>other.id===p.natural||other!==p&&other.natural===p.natural))
    throw Error('Занятый адрес: '+p.natural)
   emit(p.natural+'.html',shell)
  }
 }
 emit('.nojekyll','')
}
