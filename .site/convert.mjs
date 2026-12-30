import MarkdownIt from 'markdown-it'
import katex from 'katex'
import hljs from 'highlight.js'
import {basename} from 'node:path'
import {parse as parseHTML} from 'parse5'
import {parse as parseJS} from 'acorn'

// Inspect the saved document without executing it. Only JSON literals are read.
function bookData(scripts,fail){
 const result=new Map()
 for(const code of scripts){
  if(!/\b(?:book|bankData)\b/.test(code))continue
  for(const node of parseJS(code,{ecmaVersion:'latest'}).body){
   if(node.type!=='VariableDeclaration')continue
   for(const {id,init} of node.declarations){
    if(!['book','bankData'].includes(id.name))continue
    if(result.has(id.name)||init?.type!=='ObjectExpression')fail(id.name)
    result.set(id.name,JSON.parse(code.slice(init.start,init.end)))
   }
  }
 }
 if(!result.has('book')||!result.has('bankData'))fail('нет настроек или банка')
 return {settings:result.get('book'),bank:result.get('bankData')}
}

export function readTextbook(raw,fail){
 const scripts=[],sections=[],ids=new Map()
 let info
 function visit(node,owner){
  if(node.attrs){
   const attrs=Object.fromEntries(node.attrs.map(a=>[a.name,a.value]))
   const {id,type}=attrs
   if(id)ids.set(id,(ids.get(id)||0)+1)
   if(id==='itmo-textbook'){
    if(info!==undefined||node.tagName!=='script'||type!=='application/json')fail('описание учебника')
    info=JSON.parse(node.childNodes.map(n=>n.value).join(''))
   }else if(node.tagName==='script'&&(!type||type==='text/javascript')){
    scripts.push(node.childNodes.map(n=>n.value).join(''))
   }
   if(node.tagName==='section'&&('data-n' in attrs||/^(?:ch\d+|q[\d-]|task-\d+)/.test(id||''))){
    owner={id,n:attrs['data-n'],headings:[]}
    sections.push(owner)
   }
   if(node.tagName==='h3'&&owner&&/^(?:ch|task-)/.test(owner.id))owner.headings.push(id)
  }
  for(const child of node.childNodes||[])visit(child,owner)
 }
 visit(parseHTML(raw))
 if(info===undefined)return null
 if(info?.version!==1||!Array.isArray(info.chapters)||!Array.isArray(info.tickets)||
    !info.tickets.length||info.tasks!==undefined&&(!Array.isArray(info.tasks)||!info.tasks.length))fail('структура')
 const {settings,bank}=bookData(scripts,fail)
 const practice=info.tickets.some(t=>t?.extras?.length)
 if(settings.firstTicket!==info.first||settings.practice!==practice||
    settings.key!==(info.id==='probability-exam'?'tv10-':'study-'+info.id+'-')||
    Object.keys(bank).length!==(practice?info.tickets.length:0))fail('настройки или прогресс')
 let index=0
 for(const [kind,rows] of [['chapters',info.chapters],['tickets',info.tickets],['tasks',info.tasks||[]]]){
  for(const [i,row] of rows.entries()){
   const actual=sections[index++]
   if(!row||!actual||actual.id!==row.id||actual.n!==String(i+1)||ids.get(row.id)!==1)fail(kind+' №'+(i+1))
   if(kind==='tickets'){
    const extras=bank[i+1]??[]
    if(!Array.isArray(extras)||!Array.isArray(row.extras)||!!row.extras.length!==practice||
       JSON.stringify(row.extras)!==JSON.stringify(extras.map(x=>x.id)))fail('банк '+row.id)
   }else{
    const headings=actual.headings
    // Older v1 task records have no count. Only this compatibility path infers it.
    if(kind==='tasks'&&row.sections===undefined)row.sections=headings.length
    if(row.sections!==headings.length||
       headings.some((id,j)=>id!==row.id+'s'+(j+1)||ids.get(id)!==1))fail('подразделы '+row.id)
   }
  }
 }
 if(index!==sections.length)fail('лишние разделы')
 return info
}

export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const anchor=s=>s.toLowerCase().replace(/[^\p{L}\d]+/gu,'-').replace(/^-|-$/g,'')
export const stats={math:0,images:0,code:0,diagrams:0}
// Annotate Markdown tokens only after building the search index and assigning ids.
const groups={__proto__:null,определение:'def',свойство:'prop',свойства:'prop',дополнительно:'extra',дополнение:'extra',проверка:'proof',решение:'proof',обоснование:'proof',вывод:'proof',теорема:'thm',лемма:'thm',утверждение:'thm',следствие:'thm',доказательство:'proof',пример:'ex',замечание:'note'}
const keyword=Object.keys(groups).join('|')
const stem='(?:'+keyword+')(?:[ \\u00a0]+\\d+(?:\\.\\d+)*)?'
const suffix='(?:[ \\u00a0]+\\([^()\\nΣ]{1,72}\\))?[.:]'
const literal=new RegExp('^'+stem+suffix+'(?=\\s|$)','iu')
const standalone=new RegExp('^'+stem+'$','iu')
const named=/^(?:теорема|лемма|следствие|утверждение|пример|замечание|определение|свойство) [\p{L}\d ,–—-]{1,64}[.:]$/iu
const extra=new RegExp('^'+suffix+'(?=\\s|$)','u')
function tagLabels(tokens){
 for(const [i,t] of tokens.entries()){
  if(t.type!=='inline'||tokens[i-1]?.type!=='paragraph_open')continue
  const kids=t.children
  const a=kids.findIndex(x=>x.type!=='text'||x.content)
  if(a<0)continue
  const first=kids[a], strong=first.type==='strong_open'
  if(strong&&kids[a+2]?.type!=='strong_close')continue
  const text=kids[a+Number(strong)]
  if(text?.type!=='text')continue
  const captionText=strong?text.content.replace(/^\d+(?:\.\d+)*[.)]\s+/u,''):text.content
  const word=captionText.match(/^\p{L}+/u)?.[0]
  const caption=strong&&/^\p{L}[\p{L}\d ,–—-]{0,89}[.:]?$/u.test(captionText)
  const key=groups[word?.toLowerCase()]||(caption&&(/пример[.:]?$/iu.test(text.content)?'ex':'label'))
  if(!key||strong&&(/Σ(?:TEX|REF)\d+Σ/.test(text.content)))continue
  let end=a,tail=0
  if(strong){
   end=a+2
   if(standalone.test(text.content)||caption&&!/[.:]$/.test(text.content)){
    const after=kids[end+1]
    if(after?.type!=='text')continue
    tail=after.content.match(extra)?.[0].length
    if(!tail)continue
    end++
   }else if(!caption&&!named.test(text.content)&&text.content.match(literal)?.[0]!==text.content)continue
  }else{
   tail=text.content.match(literal)?.[0].length
   if(!tail)continue
  }
  if(tail&&tail<kids[end].content.length){
   const rest=new t.constructor('text','',0)
   rest.content=kids[end].content.slice(tail)
   kids[end].content=kids[end].content.slice(0,tail)
   kids.splice(end+1,0,rest)
  }
  const open=new t.constructor('label_open','span',1)
  open.attrSet('class','sem '+key)
  kids.splice(end+1,0,new t.constructor('label_close','span',-1))
  kids.splice(a,0,open)
 }
}

export function convert(page,pages,assets){
 const md=new MarkdownIt({html:false,linkify:false})
 const titles=[], math=[], special=[]
 let text=page.raw.replace(/\r/g,'').replace(/^---\n[\s\S]*?\n---\n/,'').trim()
 // The legacy probability notes use a standalone proof-end symbol.
 if(page.course.kind==='prob')text=text.replace(/[ \t]*\$\\blacksquare\$[ \t]*$/gm,'')
 const h=text.match(/^# (.+)/)
 page.heading=h?.[1].replace(/^Л(?:екция\s*)?[\d.]+[-–Л\d.]*\s+/,'')||page.title
 if(h)text=text.slice(h[0].length).trimStart()
 text=text.replace(/^\*\*Оглавление\*\*\s*\n+(?:[-*] \[\[#[^\n]+\n+)+/,'')
 function tex(expr,display){
   stats.math++
   try{return katex.renderToString(expr.trim(),{displayMode:display,throwOnError:true,strict:false,trust:false,output:'htmlAndMathml'})}
   catch(e){throw Error(page.name+' '+expr.slice(0,100)+' '+e.message)}
 }
 // Preserve TeX before Markdown handles table pipes, underscores and escaped delimiters.
 text=text.replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$|`[^`\n]+`|\$\$([\s\S]+?)\$\$|(?<!\\)\$(?!\s)((?:\\.|[^$\n])+?)(?<!\s)\$/gm,(m,block,inline)=>{
    if(!m.startsWith('$'))return m
    const slot='ΣTEX'+math.length+'Σ'
    math.push([block??inline,block!=null])
    return block!=null?'\n\n'+slot+'\n\n':slot
 })
 text=text.replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$|`[^`\n]+`|(!?)\[\[([^\]\n]+)\]\]|<\/?(?:u|sup|sub|br|mark|kbd)\s*\/?>/gm,(m,img,dest)=>{
   if(m.startsWith('`'))return m
   let html=m
   if(dest){
    const [target,alias]=dest.replace('\\|','|').split('|')
    const [name,section]=target.split('#')
    if(img){
     const key=basename(name),url=assets.get(page.course.key+'/'+key)
     if(!url)throw Error('Missing picture: '+key)
     stats.images++
     html=`<button class="figure" type="button" aria-label="Увеличить изображение"><img loading="lazy" src="${url}" alt="${esc(key.replace(/\.\w+$/,''))}"></button>`
    }else{
     const to=name?pages.find(p=>p.name===basename(name,'.md')&&p.course===page.course)||pages.find(p=>p.name===basename(name,'.md')):page
     if(!to)throw Error('Missing link '+name)
     html=`<a href="${to===page?'':to.url}${section?'#'+(to.sections?.get(anchor(section))??anchor(section)):''}">${esc(alias||name||section)}</a>`
    }
   }
   return 'ΣREF'+(special.push(html)-1)+'Σ'
 })
 const unpack=s=>s.replace(/ΣREF(\d+)Σ/g,(_,i)=>special[i]).replace(/ΣTEX(\d+)Σ/g,(_,i)=>tex(...math[i]))
 const simple=s=>s.replace(/ΣTEX(\d+)Σ/g,(_,i)=>math[i][0]).replace(/ΣREF(\d+)Σ/g,(_,i)=>special[i].replace(/<[^>]*>/g,'')).replace(/[*`]/g,'')
 const tokens=md.parse(text,{})
 const ids=new Set()
 page.sectionKeys=new Set()
 page.headingIds=[]
 for(const [i,t] of tokens.entries()){
  if(t.type==='heading_open'){
   const title=simple(tokens[i+1].content)
   const base=anchor(title)||'part';let id=base,n=1
   while(ids.has(id))id=base+'-'+(++n)
   ids.add(id)
   if(t.tag==='h2'){
    page.sectionKeys.add(id)
    id=page.sections?.get(id)??id
   }
   page.headingIds.push(id)
   t.attrSet('id',id)
   if(t.tag==='h2')titles.push({title,id})
  }
 }
 // Index visible text by target. Skip list markup, SVGs and rendered math internals.
 page.parts=[]
 for(const [i,t] of tokens.entries()){
  if(t.type==='fence'&&t.info.trim()!=='mermaid'){
   const id='code-'+i
   t.attrSet('id',id)
   page.parts.push([id,t.content.trim(),'code'])
  }
  if(t.type!=='inline')continue
  const parent=tokens[i-1]
  let label=simple(t.content.replace(/ΣTEX(\d+)Σ/g,(_,n)=>math[n][0].replace(/\\[a-z]+/gi,' ').replace(/[{}^_]/g,' '))).replace(/\s+/g,' ').trim()
  if(!label||/^\[[ xX]\]\s/.test(label))continue
  const heading=parent.type==='heading_open'
  const node=parent.hidden?tokens[i-2]:parent
  if(!node||node.nesting!==1)continue
  const id=node.attrGet('id')||'passage-'+i
  node.attrSet('id',id)
  page.parts.push([id,label,heading?'heading':'body'])
 }
 if(page.section==='Лекции')tagLabels(tokens)
 md.renderer.rules.fence=(tokens,i)=>{
  const t=tokens[i],lang=t.info.split(/\s/)[0].toLowerCase()
  if(lang==='mermaid'){stats.diagrams++;return '<pre class="mermaid">'+esc(t.content)+'</pre>'}
  stats.code++
  const code=hljs.getLanguage(lang)?hljs.highlight(t.content,{language:lang}).value:esc(t.content)
  return `<div class="snippet" id="${t.attrGet('id')}"><div>${esc(lang||'text')}<button class="copy">Копировать</button></div><pre><code>${code}</code></pre></div>`
 }
 let body=unpack(md.renderer.render(tokens,md.options,{}))
 body=body.replace(/<table>/g,'<div class="table"><table>').replace(/<\/table>/g,'</table></div>')
 .replace(/<p>(<span class="katex-display">.*?<\/span>)<\/p>/gs,(match,value)=>value.includes('</p>')?match:value)
 .replace(/<p>(<button class="figure"[^>]+><img [^>]+><\/button>)<\/p>/g,'$1')
 .replace(/<li>\s*(?:<p>)?\[([ xX])\] ([\s\S]*?)(?:<\/p>)?\s*<\/li>/g,(_,x,label)=>'<li class="question"><label><input type="checkbox" '+(x===' '?'':'checked')+'><span>'+label+'</span></label></li>')
 page.toc=titles
 page.body=body
 page.search=simple(text).replace(/[\n \t]+/g,' ').slice(0,250000)
}
