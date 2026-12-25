import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {basename,dirname,join,extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {convert,stats,esc,anchor} from './convert.mjs'
import {execFileSync} from 'node:child_process'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const dist='dist'
fs.mkdirSync(dist,{recursive:true})
const emit=(k,s)=>fs.writeFileSync(join(dist,k),s)
function cp(s,k){
 if(fs.statSync(s).isDirectory()){
  fs.mkdirSync(join(dist,k),{recursive:true})
  for(const name of fs.readdirSync(s))cp(join(s,name),join(k,name))
 }else fs.copyFileSync(s,join(dist,k))
}
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
const list=execFileSync('git',['-C','..','ls-files','-z'],{encoding:'utf8'}).split('\0')
const names={'Базы данных':'db','Математический анализ':'math','ООП':'oop','Теория вероятности':'prob','Технологии ИИ':'ai'}
// The section order is shared by the directory and the reader.
const sections=[['Лекции','lectures',''],['Экзамен','exam','exam-'],['Рубежки','rk','rk-']]
const courses=[],pages=[],assets=new Map()
for(const path of list.sort()){
 const [sem,name,section,file,image]=path.split('/')
 if(!/^\d+ Семестр$/.test(sem)||!file)continue
 const key=sem.split(' ')[0]+'-'+(names[name]||hash(name))
 const source='../'+path
 if(section==='Картинки'&&image&&['Лекции','Экзамен'].includes(file)){
  const url='fig-'+hash(path)+extname(image)
  cp(source,url);assets.set(key+'/'+image,url);continue
 }
 const spec=sections.find(([name])=>name===section)
 if(!spec||!/\.(md|html)$/.test(file)||image)continue
 let course=courses.find(c=>c.key===key)
 if(!course){
  course={sem,name,key,kind:names[name]||'folder',url:key+'.html',sections:sections.map(([name,id])=>({name,id,items:[]}))}
  courses.push(course)
 }
 const html=file.endsWith('.html'),title=basename(file,extname(file))
 const num=section==='Лекции'?title.match(/^Л([\d.]+(?:-Л\d+)?)\.\s/)?.[1]:null
 const rk=section==='Рубежки'?title.match(/^РК(\d+)\./)?.[1]:null
 const url=key+'-'+spec[2]+(num?.replace('Л','')||rk||hash(title))+'.html'
 if(pages.some(p=>p.url===url))throw Error('Нужен уникальный адрес: '+path)
 const p={name:title,course,url,html,section,num:num?.replace('-Л','–'),title:title.replace(/^Л[\d.]+(?:-Л\d+)?\.\s/,''),raw:fs.readFileSync(source,'utf8').replace(/^\uFEFF/,''),source}
 pages.push(p)
 course.sections.find(s=>s.name===section).items.push(p)
 if(html)cp(source,url)
 else cp(source,url.replace('.html','.md'))
}
for(const c of courses)for(const section of c.sections){
 section.items.sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true}))
}
if(!pages.length)throw Error('Нет публичных заметок')
for(const p of pages)if(!p.html)convert(p,pages,assets)
console.log(courses.length,pages.length,stats)
import {render,library} from './views.mjs'
for(const name of ['app.js','style.css','mark.svg'])cp(name,name)
for(const family of ['onest','golos-text']){
 for(const subset of ['latin','cyrillic'])cp('node_modules/@fontsource-variable/'+family+'/files/'+family+'-'+subset+'-wght-normal.woff2',family+'-'+subset+'.woff2')
 cp('node_modules/@fontsource-variable/'+family+'/LICENSE',family+'-LICENSE.txt')
}
cp('node_modules/katex/dist/katex.min.css','katex.min.css')
cp('node_modules/katex/dist/fonts','fonts')
cp('node_modules/mermaid/dist/mermaid.min.js','mermaid.min.js')
emit('search.js','window.catalog='+JSON.stringify(pages.map(p=>[p.title,p.course.name,p.url,p.search||'',p.num?'Лекция '+p.num:p.section]))+';')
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
emit('library.js','window.library='+JSON.stringify(library(pages,asset))+';')
emit('index.html',render(asset,courses))
for(const c of courses)emit(c.url,render(asset,courses,c))
for(const p of pages)if(!p.html)emit(p.url,render(asset,courses,p.course,p))
emit('.nojekyll','')
