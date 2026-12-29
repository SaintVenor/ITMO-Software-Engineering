(async()=>{
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)), root=document.documentElement,R=$('#reader'),T=$('#tree'),O=$('#toc'),D=$('#modal')
// A cached page from the previous layout may still request the latest app.js.
if(!document.body.hasAttribute('data-route')){
 const u=new URL(location.href)
 if(!u.searchParams.has('refresh')){u.searchParams.set('refresh','1');location.replace(u)}
 return
}
const {entries:pages,covers,notes,profiles,diagram}=window.library
const by=id=>pages.find(p=>p.id===id)
// k selects artwork. The course URL key is shared by the tree, navigation and progress.
const courseKey=p=>p.courseKey||p.sem+'-'+p.k
const treeKey=p=>p.k==='folder'?courseKey(p):p.sem+p.k
const lecture=p=>p?.section==='Лекции'
const courses=new Map()
for(const p of pages){
 const key=courseKey(p)
 if(!courses.has(key))courses.set(key,[])
 courses.get(key).push(p)
}
for(const [,,url,text] of window.catalog){
 const page=by(url.slice(0,-5))
 if(page)page.parts=text
}
window.noteBodies=Object.create(null)
const pending=new Map()
function load(src){
 if(!pending.has(src))pending.set(src,new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=src
  script.onload=resolve
  script.onerror=()=>{pending.delete(src);reject(Error('Не удалось загрузить '+src))}
  document.head.append(script)
 }))
 return pending.get(src)
}
const svg={
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 cycle:'M3 11a9 9 0 0 1 15-6l3 3m0-6v6h-6M21 13a9 9 0 0 1-15 6l-3-3m0 6v-6h6',
 locate:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 unfold:'M6 8l6-5 6 5M6 16l6 5 6-5',
 report:'M5 21V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0',external:'M14 4h6v6M20 4L9 15M11 5H4v15h15v-7',
 undo:'M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
 tree:'M3 4h18v16H3z M10 4v16',toc:'M8 6h13M8 12h13M8 18h13M3 6h.4M3 12h.4M3 18h.4',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',moon:'M20.7 14.3A9 9 0 0 1 9.7 3.2a9 9 0 1 0 11 11.1Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',x:'M6 6l12 12M6 18L18 6',folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z',arrow:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v6l3 2',book:'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14',plus:'M4 12h16M12 4v16',minus:'M4 12h16',up:'M5 15l7-7 7 7',prob:'M2 18h20M2 15c6 0 5-11 10-11s4 11 10 11M12 12v2',db:'M20 6a8 3 0 1 1-16 0 8 3 0 1 1 16 0M4 6v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',math:'M20 4H6l7 8-7 8h14',oop:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',ai:'M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10',file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',closeall:'M6 3l6 5 6-5M6 21l6-5 6 5'}
const brandMark='<svg viewBox="0 0 64 64" aria-hidden="true"><g class="saintvenor-mark" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.6"><path d="M55 17V55Q55 60 50 60H14Q9 60 9 55V9Q9 4 14 4H42L55 17Z M42 4V13Q42 17 46 17H55"/><path stroke-width="3.9" d="M18 39H25.5a3.75 3.75 0 0 0 0-7.5h-3.8a3.75 3.75 0 0 1 0-7.5H31l7.5 15L46 24"/><path stroke-width="2.7" d="M18 47H46M18 53H36M18 15H20M25 15H27M32 15H34"/></g></svg>'
const I=k=>'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+svg[k]+'"/></svg>'
const btn=(act,title,face=I(act))=>'<button type="button" data-act="'+act+'" aria-label="'+title+'" title="'+title+'">'+face+'</button>',esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'), num=n=>String(n).padStart(2,'0')
/* Local reader state. Writes happen synchronously before the promise resolves,
   including on pagehide. Only changed records are written across browser tabs. */
function localReaderState(pages){
 const prefix='itmo:v3:'
 const layout={
  progress:['pos','boxes','ratings','read','last','lastLecture'],
  workspace:['tabs','open','sem','offsets'],
  device:['prefs','size','leading','dbFold']
 }
 const maps=new Set(['pos','boxes','ratings','read','open','offsets','prefs'])
 // null means Auth has not yet selected a profile. Never seed this
 // temporary view with guest marks or write its edits to the guest key.
 let owner=''
 const unsaved=new Map()
 let retryTimer
 function combine(entries,patch){
  for(const [key,r] of Object.entries(patch)){
   const old=entries[key]
   if(!old||r.updatedAt>old.updatedAt||r.updatedAt===old.updatedAt&&JSON.stringify(r.value)>JSON.stringify(old.value))entries[key]=r
  }
  return entries
 }
 function persist(patch){
  const key=progressKey()
  const pending=combine({...unsaved.get(key)},patch)
  clearTimeout(retryTimer)
  try{
   const data=JSON.parse(localStorage.getItem(key))
   if(data&&data.version!==3)throw Error('format')
   const records=combine(data?.records||{},pending)
   localStorage.setItem(key,JSON.stringify({version:3,records}))
   unsaved.delete(key)
  }catch{
   unsaved.set(key,pending)
   retryTimer=setTimeout(retryLocal,15000)
  }
  if(storageError!==unsaved.has(key)||warning.textContent)showStorageError(unsaved.has(key))
 }
 function retryLocal(){
  if(owner!==null&&unsaved.has(progressKey()))persist({})
 }
 const progressKey=()=>prefix+'progress'+(owner?':'+owner:'')
 const bucket=group=>group==='progress'?progressKey():prefix+group
 const previous=new Map()
 const get=key=>{try{return localStorage.getItem(key)}catch{return null}}
 const parse=key=>{try{return JSON.parse(get(key))}catch{return null}}
 const old=key=>get('itmo:'+key)
 const oldId=key=>{
  const url=old(key)
  return pages.find(p=>p.id+'.html'===url)?.id
 }
 // Frozen order from the last index-based release. Never regenerate from reordered notes.
 const legacyQuestions={
  "3-prob-exam-39d8c01e6107": [
    "09b70d25bc85",
    "9bd102d97189",
    "928606659210",
    "e70036c9276f",
    "f6ed6a8c7618",
    "aabfc77888fe",
    "3ceef8502a62",
    "d2cdff3a751d",
    "15eed2e387e2",
    "87ef56b8ecdb",
    "fb000ca0efba",
    "0613433b47d9",
    "895f4e69a935",
    "39b138de5d1c",
    "9d4c0f144d7c",
    "f62d4a204cf0",
    "a3cf5b428daf",
    "62baf4d9f688",
    "217973ea3dcb",
    "dc2ae3bf41dc",
    "c5693a9811a4",
    "ebd462862cf6",
    "7ff37aa46ec4",
    "a9203923d100",
    "cc4cf37955c9",
    "39440d244f0e",
    "1edaaf521d3c",
    "04dde2cb3b76",
    "14444abf1244",
    "4523db149ae8",
    "a4ca91454829",
    "39fd56040d77",
    "7972b2296165",
    "a0f50c68b4fd",
    "49fd651eb34b",
    "ab1202051896",
    "9d81f3bc58b9",
    "07482b988948",
    "2acd8d64a03c",
    "166f22b64ed5",
    "d7c71f0c899b",
    "88c66ed1c991",
    "55cb361d55e3",
    "7d0f154f75e1",
    "901803cdfa07",
    "1d9bcedda5e9",
    "ff506a26bb3d",
    "da019d9806d7",
    "50e519cc56d9",
    "ceff01819692"
  ]
}

 function migrate(){
  const legacy=parse('itmo:workspace')||{}
  const {tabs,sem,size,leading,dbFold,lastLecture}=legacy
  const state={tabs,sem,size,leading,dbFold,lastLecture,last:legacy.last??oldId('last'),
   pos:{...legacy.pos},read:{...legacy.read},open:{...legacy.open},offsets:{...legacy.offsets},
   boxes:{},ratings:{},prefs:{...legacy.prefs}}
  if(old('theme'))state.prefs.dark??=old('theme')==='dark'
  if(old('left'))state.prefs.noTree??=old('left')==='hide'
  if(old('right'))state.prefs.noToc??=old('right')==='hide'
  if([16,18,20,22].includes(Number(old('font'))))state.size??=Number(old('font'))
  function folder(before,after){
   const value=old('branch:'+before)
   if(value!==null)state.open[after]??=value==='1'
  }
  for(const p of pages){
   const course=courseKey(p)
   const last=oldId('last:'+course)
   if(last)state.read[course]??=last
   folder('sem-'+p.sem,p.sem)
   folder(course,treeKey(p))
   const part={'Лекции':'lectures','Экзамен':'exam','Рубежки':'rk'}[p.section]
   if(part)folder(course+'-'+part,treeKey(p)+p.section)
   const pixels=Number(old(p.id+'.html:scroll'))
   if(!(p.id in state.pos)&&pixels>0)state.pos[p.id]={pixels}
   const ids=p.textbook?[]:legacyQuestions[p.id]||p.questions||[]
   ids.forEach((id,i)=>{
    const value=old(p.id+'.html:check:'+i)
    const checked=legacy.boxes?.[p.id+i]??(value===null?undefined:value==='yes')
    if(typeof checked==='boolean')state.boxes[p.id+':'+id]=checked
   })
  }
  return state
 }
 function records(state,visit){
  for(const [group,fields] of Object.entries(layout)){
   for(const field of fields){
    if(maps.has(field)){
     for(const [id,value] of Object.entries(state[field]||{}))visit(group,field,id,value)
    }else if(state[field]!==undefined)visit(group,field,null,state[field])
   }
  }
 }
 async function save(state){
  const updates=new Map()
  records(state,(group,field,id,value)=>{
   const key=id===null?field:field+':'+id
   const json=JSON.stringify(value)
   if(previous.get(key)===json)return
   if(!updates.has(group))updates.set(group,new Map())
   updates.get(group).set(key,{value,json})
  })
  for(const [group,changes] of updates){
   if(group==='progress'){
    const entries=owner===null?unsaved.get(null):read()
    const patch={}
    for(const [key,{value,json}] of changes){
     const stamp=entries?.[key]?.updatedAt
     patch[key]={value:structuredClone(value),updatedAt:Math.max(Date.now(),Number.isSafeInteger(stamp)?stamp+1:0)}
     previous.set(key,json)
    }
    if(owner===null)unsaved.set(null,{...entries,...patch})
    else{
     if(owner)cloud?.changed([...changes.keys()].some(k=>!k.startsWith('pos:')))
     persist(patch)
    }
    continue
   }
   const current=parse(bucket(group))
   if(current?.version>3)continue
   const entries=current?.records||{}
   for(const [key,{value}] of changes){
    entries[key]={value,updatedAt:Date.now()}
   }
   try{
    localStorage.setItem(bucket(group),JSON.stringify({version:3,records:entries}))
    for(const [key,{json}] of changes)previous.set(key,json)
   }catch{/* Browsing remains available with storage disabled. */}
  }
 }
 async function load(){
  const state=migrate()
  for(const [group,fields] of Object.entries(layout)){
   const current=parse(bucket(group))
   if(current?.version!==3)continue
   for(const [key,record] of Object.entries(current.records||{})){
    const [field,...rest]=key.split(':')
    if(!fields.includes(field)||!record||!Object.hasOwn(record,'value'))continue
    if(maps.has(field))state[field][rest.join(':')]=record.value
    else state[field]=record.value
    previous.set(key,JSON.stringify(record.value))
   }
  }
  state.prefs.noToc??=true
  if(!Array.isArray(state.tabs))state.tabs=[]
  // Legacy guest migration is independent of the route being opened.
  await save(state)
  if(resuming){
   owner=null
   resetProgress(state)
  }
  return state
 }
 // Two tabs may both read the same snapshot before either writes. Replay only
 // records changed by the other writer, never its entire stale snapshot.
 function refresh(state,event){
  if(owner===null)return
  const key=progressKey()
  if(event&&(event.key!==key||event.storageArea!==window.localStorage))return
  const entries=read()
  const repair={}
  if(event?.newValue){
   let before,after
   try{before=JSON.parse(event.oldValue);after=JSON.parse(event.newValue)}catch{return}
   if(after?.version!==3)return
   for(const [name,record] of Object.entries(after.records||{})){
    if(!record||!Number.isSafeInteger(record.updatedAt)||!Object.hasOwn(record,'value'))continue
    if(record.updatedAt===before?.records?.[name]?.updatedAt)continue
    if(!layout.progress.includes(name.split(':')[0]))continue
    if(!Object.hasOwn(entries,name)||record.updatedAt>entries[name]?.updatedAt){
     entries[name]=record
     repair[name]=record
    }
   }
  }
  if(Object.keys(repair).length)persist(repair)
  const changed=new Set()
  for(const [name,record] of Object.entries(entries)){
   const [field,...parts]=name.split(':'),id=parts.join(':')
   if(!layout.progress.includes(field)||!record||!Object.hasOwn(record,'value'))continue
   if(maps.has(field)!==!!id||id==='__proto__')continue
   const json=JSON.stringify(record.value)
   if(previous.get(name)===json)continue
   // Preserve an edit made since the last save.
   const local=maps.has(field)?state[field][id]:state[field]
   if(previous.get(name)!==JSON.stringify(local))continue
   if(maps.has(field))state[field][id]=record.value
   else state[field]=record.value
   previous.set(name,json)
   changed.add(field)
  }
  return changed
 }
 function read(guest=false){
  const key=guest?prefix+'progress':progressKey()
  const data=parse(key)
  return combine(data?.version===3?data.records||{}:{},unsaved.get(key)||{})
 }
 function resetProgress(state){
  for(const name of previous.keys())if(layout.progress.includes(name.split(':')[0]))previous.delete(name)
  for(const field of layout.progress)state[field]=maps.has(field)?{}:undefined
 }
 function select(state,uid){
  const next=uid?remote.config.projectId+':'+uid:''
  if(next===owner)return new Set()
  clearTimeout(retryTimer)
  owner=next
  resetProgress(state)
  const initial=unsaved.get(null)
  unsaved.delete(null)
  if(initial)persist(initial)
  else if(unsaved.has(progressKey()))retryLocal()
  else showStorageError(false)
  refresh(state)
  return new Set(layout.progress)
 }
 function accept(patch){
  if(!owner||!Object.keys(patch).length)return
  persist(patch)
 }
 return {load,save,refresh,read,accept,select,retryLocal}
}

const actionButton=(id,label)=>btn(id,label,esc(label))
// Firebase is loaded only on demand or to resume a previous sign-in.
const remote=window.library.cloud
const enabled=remote&&(/^https?:$/.test(location.protocol))&&
 (remote.emulator?['127.0.0.1','localhost'].includes(location.hostname):location.protocol==='https:')
const marker='itmo:v3:auth:'+remote?.config.projectId
let account=null,cloud=null,starting,message='',failure='',pendingAuth=false
let resuming=false,storageError=false,authTimeout,loadAttempt=0
try{resuming=!!(enabled&&localStorage.getItem(marker))}catch{}
const warning=document.createElement('div')
warning.className='saveWarning'
warning.setAttribute('role','alert')
document.body.append(warning)
function showStorageError(value){
 storageError=value
 warning.textContent=value?(account&&message==='Синхронизировано'?'Прогресс сохранён в облаке. Локальная копия недоступна.':
  'Прогресс не записан на устройство. При закрытии вкладки несохранённые изменения могут пропасть.'):
  resuming?'Ожидаем входа. Прогресс пока только в этой вкладке. Откройте меню входа для повтора.':''
 drawAccount()
}
function syncMessage(){
 if(!storageError)return message
 const detail=message==='Синхронизировано'?'Облако подтвердило запись.':message.replace(' · изменения на устройстве','').replace('Есть изменения на устройстве','Ожидаем отправки.')
 return 'Не удалось сохранить на устройстве. '+detail
}
function buttonAccount(){
 if(!enabled)return ''
 const name=account?.displayName||account?.email||'Аккаунт'
 const icon=account?'<b>'+esc(Array.from(name)[0].toUpperCase())+'</b>':
  '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 016-6h4a6 6 0 016 6v2"/></svg><span>Войти</span>'
 return btn('account',account?name+' · '+syncMessage():'Войти',icon)
}
function accountView(){
 const providers=account?.providerData.map(p=>p.providerId)||[]
 const methods=[['google','Google'],['github','GitHub']].map(([id,name])=>{
  if(providers.includes(id+'.com'))return '<div class="connected">✓ '+name+' подключён</div>'
  return actionButton('login-'+id,(account?'Привязать ':'Войти через ')+name)
 }).join('')
 const body=account?
  '<strong>'+esc(account.displayName||account.email||'Мой аккаунт')+'</strong><p role="status">'+esc(syncMessage())+'</p>'+methods+
  actionButton('sync-now','Синхронизировать сейчас')+
  (Object.keys(storage.read(true)).length?actionButton('import-guest','Перенести гостевой прогресс'):'')+
  actionButton('logout','Выйти'):
  '<p>Продолжайте чтение на другом устройстве. После входа позиции и отметки сохраняются в Firebase. Вкладки и оформление остаются здесь.</p>'+methods+
  '<p>В Яндексе регистрация и вход могут быть недоступны. Попробуйте открыть сайт в Firefox или Chrome.</p>'+
  actionButton('dismiss','Продолжить без входа')
 return '<div class="accountPanel">'+body+'<small role="alert">'+esc(failure||warning.textContent)+'</small></div>'
}
function drawAccount(){
 const button=P?.textbook?textbookFrame()?.document.querySelector('header [data-act=account]'):$('header [data-act=account]')
 if(button)button.outerHTML=buttonAccount()
 const panel=D.querySelector('.accountPanel')
 if(!D.open||!panel)return
 panel.outerHTML=accountView()
 for(const b of D.querySelectorAll('.accountPanel button'))b.disabled=(pendingAuth||!cloud)&&b.dataset.act!=='dismiss'
}
function selectUser(uid){
 clearTimeout(authTimeout)
 resuming=false
 failure=''
 remember()
 clearTimeout(timer)
 const fields=storage.select(mem,uid)
 if(!fields.size)return
 waitingForPosition=!!uid&&!location.hash.includes("/")
 pos=mem.pos
 updateProgress(fields)
 if(P&&(!P.interactive||P.textbook)&&!restoring&&(!uid||waitingForPosition)){
  if(P.textbook)textbookFrame()?.applyPagesPosition(pos[P.id])
  else restore(pos[P.id])
  savedScroll=R.scrollTop
 }
}
async function startCloud(){
 if(!enabled||cloud)return
 if(starting)return starting
 clearTimeout(authTimeout)
 if(resuming)authTimeout=setTimeout(()=>{if(resuming)showStorageError(storageError)},6000)
 const src=new URL(remote.src,location.href)
 if(loadAttempt++)src.searchParams.set('retry',loadAttempt)
 starting=import(src.href).then(({connect})=>{
  cloud=connect({...remote,pages,select:selectUser,read:storage.read,
   accept:patch=>{
    const apply=P&&Object.hasOwn(patch,'pos:'+P.id)&&!restoring&&
     (P.textbook||savedScroll===R.scrollTop)&&waitingForPosition
    storage.accept(patch)
    refreshProgress()
    if(apply){
     if(P.textbook)textbookFrame()?.applyPagesPosition(pos[P.id])
     else {restore(pos[P.id]);savedScroll=R.scrollTop}
    }
    waitingForPosition=false
   },
   status:(user,text)=>{
    account=user
    message=text
    try{if(user)localStorage.setItem(marker,'1');else localStorage.removeItem(marker)}catch{}
    if(storageError)showStorageError(true)
    else drawAccount()
   }
  })
 }).catch(()=>{
  failure='Не удалось подключиться. Чтение доступно. Для повтора откройте меню ещё раз.'
  if(resuming)showStorageError(storageError)
 })
 .finally(()=>{starting=null;drawAccount()})
 return starting
}
async function accountAction(act){
 if(act==='account'){
  failure=''
  dialog(accountView(),'Синхронизация')
  drawAccount()
  await startCloud()
  return
 }
 if(!cloud||pendingAuth)return
 failure=''
 pendingAuth=true
 drawAccount()
 try{
  if(act==='logout'){
   remember()
   storage.retryLocal()
   if(storageError&&message!=='Синхронизировано'&&!confirm('Прогресс не сохранён на устройстве. Если отправка не удастся, вернитесь в этот аккаунт до закрытия вкладки. Выйти?'))return
   await cloud.logout()
   D.close()
  }
  if(act==='sync-now'){storage.retryLocal();cloud.retry()}
  if(act==='import-guest'&&confirm('Объединить гостевые отметки и позиции с аккаунтом? Для каждого пункта останется более свежее изменение.'))cloud.importGuest()
  if(act.startsWith('login-'))await cloud.login(act.slice(6))
 }catch(err){
  failure=({
   'auth/popup-closed-by-user':'Вход отменён.',
   'auth/popup-blocked':'Разрешите всплывающие окна для входа.',
   'auth/credential-already-in-use':'Этот способ входа уже связан с другим аккаунтом.',
   'auth/account-exists-with-different-credential':'Войдите прежним способом и привяжите второй в меню аккаунта.',
   'auth/unauthorized-domain':'Адрес сайта не разрешён в Firebase.'
  })[err.code]||'Действие не выполнено. Проверьте подключение и повторите.'
 }finally{pendingAuth=false;drawAccount()}
}
let waitingForPosition=false

const storage=localReaderState(pages)
const mem=await storage.load()
const save=()=>storage.save(mem)
let pos=mem.pos??={},tabs=mem.tabs??=[],prefs=mem.prefs??={noToc:true},P,heads=[],timer,epoch=0
const hash=(id,key='')=>'#'+id+(key?'/'+encodeURIComponent(key):''),mobile=()=>innerWidth<=800
const short=p=>({prob:'Теорвер',oop:'ООП',db:'Базы данных',math:'Матанализ',ai:'ИИ'})[p.k]||p.c
function file(p){
 if(p.n)return 'Л'+p.n
 if(p.rk)return 'РК'+p.rk
 if(p.format==='questions')return 'Вопросы'
 return p.title
}
function readingLine(){
 return $('#line')?.getBoundingClientRect().bottom||R.getBoundingClientRect().top
}
function anchorPos(){
 if(R.scrollTop<2)return null
 const article=$('article')
 if(!article)return null
 const line=readingLine(),list=Array.from(article.children)
 const block=list.findLast(el=>el.getBoundingClientRect().top<=line)||list[0]
 const heading=heads.findLast(el=>el.getBoundingClientRect().top<=line)
 const start=heading||article
 const end=heads[heads.indexOf(heading)+1]
 const y=start.getBoundingClientRect().top
 const bottom=end?.getBoundingClientRect().top??article.getBoundingClientRect().bottom
 const question=Array.from(block.querySelectorAll('li.question[id]')).find(el=>{
  const r=el.getBoundingClientRect()
  return r.top<=line&&r.bottom>line
 })
 return {revision:P.revision,question:question?.id,
  within:question?(line-question.getBoundingClientRect().top)/Math.max(1,question.offsetHeight):undefined,
  section:heading?.id||'',fraction:(line-y)/Math.max(1,bottom-y),
  block:list.indexOf(block),offset:(line-block.getBoundingClientRect().top)/Math.max(1,block.offsetHeight),
  width:article.clientWidth,height:article.offsetHeight}
}
let restoring=false,savedScroll=null
function remember(){
 if(P?.textbook){textbookFrame()?.flushPagesPosition();return}
 if(restoring||homeMode||!P||!$('article')||!R.clientWidth)return
 // Closing an idle tab must not roll back reading in a different tab.
 if(savedScroll===R.scrollTop)return
 waitingForPosition=false
 savedScroll=R.scrollTop
 pos[P.id]=anchorPos()
 save()
}
function restore(a){
 const article=$('article')
 if(!article||!a){R.scrollTop=0;return}
 if(Array.isArray(a)){
  const el=article.children[a[0]]
  if(el)R.scrollTop+=el.getBoundingClientRect().top-R.getBoundingClientRect().top+a[1]*el.offsetHeight
  return
 }
 if(a.pixels){R.scrollTop=a.pixels;return}
 const block=article.children[a.block],heading=heads.find(h=>h.id===a.section)
 const line=readingLine()
 const question=a.question&&document.getElementById(a.question)
 if(question&&article.contains(question)&&Number.isFinite(a.within)){
  R.scrollTop+=question.getBoundingClientRect().top-line+a.within*question.offsetHeight
  return
 }
 const unchanged=a.revision===P.revision&&a.width===article.clientWidth&&a.height===article.offsetHeight
 if(block&&(unchanged||(!a.revision&&!heading))){
  R.scrollTop+=block.getBoundingClientRect().top-line+a.offset*block.offsetHeight
  return
 }
 const end=heads[heads.indexOf(heading)+1]
 const y=(heading||article).getBoundingClientRect().top
 const bottom=end?.getBoundingClientRect().top??article.getBoundingClientRect().bottom
 R.scrollTop+=y-line+(bottom-y)*a.fraction
}

function theme(){
 root.dataset.dark=String(prefs.dark??true)
 for(let [key,v] of Object.entries({size:(mem.size||18)+'px',leading:mem.leading||1.7,l:(prefs.l||306)+'px',r:(prefs.r||262)+'px'}))root.style.setProperty('--'+key,v)
 root.classList.toggle('noTree',!!prefs.noTree);root.classList.toggle('noToc',!!prefs.noToc)
}
function header(){
 $('header').innerHTML='<div class="brand">'+btn('tree','Дерево предметов',panelIcon)+'<a class="word" href="'+homeLink()+'" title="Вернуться на главную"><i>'+brandMark+'</i>SaintVenor</a>'+(P?'<a class="returnCourse" href="#course-'+courseKey(P)+'">/ '+esc(short(P))+'</a>':'')+'</div>'+btn('search','Поиск по материалам · Ctrl K',I('search')+'<span>Поиск по материалам</span><kbd>Ctrl K</kbd>')+'<div class="tools">'+btn('report','Сообщить об ошибке')+btn('font','Настройки чтения','Аа')+btn('theme','Сменить тему',I(root.dataset.dark==='true'?'sun':'moon'))+btn('toc','Содержание',panelIcon)+buttonAccount()+'</div>'
}
function applyType(){let at=anchorPos();theme();restore(at);save()}
function settings(){
 function slider(key,text,min,max,step,value){return '<label class="slider">'+text+'<output>'+value+(key==='size'?' px':'')+'</output><input id="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>'}
 dialog(slider('size','Размер текста',14,28,1,mem.size||18)+slider('leading','Межстрочный интервал',1.3,2.2,.05,mem.leading||1.7)+btn('reset','Сбросить','Вернуть стандартные значения'),'Настройки чтения')
 D.querySelectorAll('input').forEach(el=>el.oninput=()=>{el.previousElementSibling.textContent=el.value+(el.id==='size'?' px':'');mem[el.id]=+el.value;applyType()})
}

const item=p=>'<a class="leaf '+(p===P?'on':'')+'" href="'+hash(p.id)+'" title="'+esc(p.title)+'"><small>'+(p.n||I('file'))+'</small><span>'+esc(p.title)+'</span></a>'
function tree(revealActive=true){
 const y=T.scrollTop,open=mem.open??={}
 function branch(group,cls,name,key,body,defaultOpen){
 let active=group.includes(P),opened=(active&&revealActive)||(open[key]??defaultOpen)
 return '<details class="'+cls+'" data-key="'+key+'" '+(opened?'open':'')+'><summary>'+I('arrow')+name+'</summary>'+body+'</details>'
 }
 T.innerHTML=treeTools()+[...new Set(pages.map(p=>p.sem))].map(sem=>{
 const items=pages.filter(p=>p.sem===sem)
 let rows=groups(sem).map(group=>{
 const p=group[0],key=treeKey(p)
 let body=[...new Set(group.map(p=>p.section))].map(s=>{
 let all=group.filter(p=>p.section===s)
 return branch(all,'section',I('folder')+s+'<small>'+all.length+'</small>',key+s,all.map(item).join(''),all.length===1)
 }).join('')
 return branch(group,'subject',I(p.k)+esc(p.c),key,body,false)
 }).join('')
 return branch(items,'semester',sem+' семестр',sem,rows,false)
 }).join('')+'<div class="grip" data-side="l"></div>'
 T.scrollTop=y
 let a=T.querySelector('.on');if(a&&a.offsetHeight&&(a.offsetTop<T.scrollTop||a.offsetTop>T.scrollTop+T.clientHeight-60))T.scrollTop=a.offsetTop-T.clientHeight*.4
 T.querySelectorAll('details').forEach(d=>d.ontoggle=()=>{if(!d.isConnected)return;open[d.dataset.key]=d.open;save()})
}
let closedSet=null
function treeTools(){
 return '<div class="treeTools" role="group" aria-label="Дерево материалов"><strong>Материалы</strong>'+
  (P?btn('locate','Показать текущий файл',I('locate')):'')+
  btn('unfold','Развернуть всё',I('unfold'))+
  btn('fold','Свернуть всё',I('closeall'))+
  btn('hide','Закрыть панель',I('x'))+'</div>'
}
function changeTree(action){
 const active=T.querySelector('.leaf.on')
 for(const d of T.querySelectorAll('details')){
  if(action==='locate'&&!d.contains(active))continue
  d.open=action!=='fold'
  mem.open[d.dataset.key]=d.open
 }
 if(action==='locate')active?.scrollIntoView({block:'center'})
 else T.scrollTop=0
 save()
}
function top(){
 const line=$('#line')
 line.innerHTML='<div class="tabStrip"></div>'+(tabs.length>1?btn('closeAllTabs','Закрыть остальные вкладки',I('x')):'')
 const slot=line.firstElementChild
 slot.innerHTML=tabs.map(id=>{
  const p=by(id)
  const close=btn('close:'+id,'Закрыть вкладку',I('x'))
  return '<div class="tab '+(id===P?.id?'on':'')+'"><a href="'+hash(id)+'" title="'+esc(p.title)+'">'+I(p.k) +esc(short(p))+' · '+esc(file(p))+'</a>'+close+'</div>'
 }).join('')+btn('plus','Открыть материал')
 slot.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
 slot.onwheel=e=>{
  if(slot.scrollWidth>slot.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){
   e.preventDefault();slot.scrollLeft+=e.deltaY
  }
 }
}
function clearDesk(){
 if(!tabs.length)return
 closedSet={ids:tabs.slice(),active:P?.id||tabs.at(-1)}
 tabs.length=0
 save()
 history.replaceState(null,'','#workspace')
 paint()
}
let kitten=-1,catsSeen=0
const kittenLines=[
 'У жизни больше одной вкладки',
 'Сон тоже входит в учебный план',
 'Пора выйти в открытый мир',
 'Даже я моюсь. А я кот.',
 'Разрешаю одну катку. Ладно, две.',
 'Потрогай траву. Говорят, графика отличная.',
 'Обед по расписанию. Расписание я съел.',
 'В наушниках дедлайнов не слышно',
 'Делу — время, а потехе можно и денёчек.',
 'Вчера гулял с друзьями. Ты про своих тоже не забывай.'
]
// Each scene layers accessories around the same face and paws.
function catScene(n){
 const paper='var(--bg)',blue='var(--tint)'
 switch(n){
 case 3:return {
  behind:`<path d="M44 170V39Q44 15 66 15Q85 15 85 34" stroke-width="5"/>
   <path d="M67 43Q85 18 103 43Z" fill="${blue}"/>
   <path d="M73 50l-8 38m19-38-4 46m15-46 1 32" stroke-dasharray="4 7"/>
   <circle cx="265" cy="57" r="12"/><path d="M258 56q1-5 6-6"/>
   <circle cx="285" cy="83" r="5"/><circle cx="248" cy="35" r="4"/>`,
  hat:`<path d="M136 50q-9-13 6-16q2-14 16-8q11-18 24-2q16-3 15 13q17 7 5 15Z" fill="${blue}"/><circle cx="150" cy="12" r="5"/>`,
  front:`<path d="M84 169l-5 16m172-16 5 16" stroke-width="6"/>
   <path d="M57 120Q59 178 105 178H232Q272 178 279 120Z" fill="${blue}"/>
   <path d="M56 115q-6-17 12-15q6-15 18 1q12-1 13 14M222 117q8-19 23-9q12-13 22 0q14-2 12 9" fill="${paper}"/>
   <rect x="47" y="113" width="241" height="14" rx="7" fill="${paper}"/>
   <path d="M144 146q11 2 21-3q-4-19 10-18q12 0 10 13l8 3-10 4q5 17-15 17q-18 0-24-16Z" fill="#ffd381" stroke="#ba883e"/>
   <circle cx="178" cy="135" r="1.6" fill="#453927" stroke="none"/>`
 }
 case 4:return {
  behind:`<path d="M139 157Q112 207 72 158Q36 111 72 91" stroke-dasharray="4 5"/>
   <g fill="#ee97ac" stroke="none">${[40,64,88].map(x=>`<path transform="translate(${x} 47)" d="M0 5V0h6v4h4V0h6v9h-4v4h-3v3H7v-3H4V9H0Z"/>`).join('')}</g>
   <path d="M262 49h21m-10-10v20m10 12h12m-6-6v12" stroke-width="4"/>`,
  front:`<path d="M92 121Q95 103 119 105L145 113H195L221 105Q245 103 248 121L261 165Q264 184 248 182Q238 181 218 157H122Q102 181 92 182Q76 184 79 165Z" fill="${blue}"/>
   <path d="M114 131v21m-10-10h20" stroke-width="6"/>
   <circle cx="226" cy="134" r="4" fill="#f4a6bd"/><circle cx="237" cy="145" r="4" fill="#8cdccb"/>
   <circle cx="215" cy="145" r="4"/><path d="M154 135h9m14 0h9" stroke-width="4"/>`
 }
 case 5:return {
  behind:`<circle cx="63" cy="50" r="15" stroke="#e2ad55" fill="#fdd673" fill-opacity=".22"/>
   <path d="M63 24v-7m0 59v7M37 50h-7m59 0h7M44 31l-5-5m43 43 5 5M44 69l-5 5m43-43 5-5" stroke="#e2ad55"/>
   <path d="M250 58q8-11 16 0q9-11 17 0m-8-19q7-8 13 0q7-8 13 0"/>`,
  hat:`<path d="M168 49q-1-18 8-25M171 37q-21 0-21-16q16 0 21 16M174 28q1-19 19-17q-1 17-19 17" fill="#86d9a7" stroke="#54af83"/>`,
  front:`<path d="M36 186Q170 71 304 186Z" fill="${blue}"/>
   <g stroke="#66bb91">${Array.from({length:17},(_,i)=>`<path transform="translate(${43+i*16} ${181-(i%3)*10})" d="M-6-10l6 10 2-15m-2 15 7-7"/>`).join('')}
   <path d="M70 170q-1-23-14-40m202 40q2-20 16-33"/></g>
   ${[[56,130],[274,137]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path d="M0-6C-13-21-23 0-7 0C-24 12-1 23 0 7C9 23 24 4 7 0C22-8 6-22 0-6Z" fill="${paper}"/><circle r="4" fill="#ffce65" stroke="none"/></g>`).join('')}`
 }
 case 6:return {
  behind:`<path d="M51 98q-11-11 1-23t0-22M71 89q-11-11 1-23t0-22M253 157l36-99m-23 98 39-91" stroke-width="3"/>`,
  front:`<ellipse cx="170" cy="135" rx="83" ry="16" fill="${blue}"/>
   <path d="M96 135q12-23 24-7q14-25 28-1q20-26 34 2q16-17 31-2q26-15 29 8M141 133q7-39 21-16q7 13 15 0q15-25 19 17"/>
   <path d="M143 182h54v-13h-54Z" fill="${paper}"/>
   <path d="M87 135Q170 151 253 135Q247 175 170 175Q93 175 87 135Z" fill="${blue}"/>
   <path d="M97 147q74 14 146 0" opacity=".6"/>
   <path d="M158 160q10-10 20 0l7-5v10l-7-5q-10 10-20 0" fill="currentColor"/>`
 }
 case 7:return {
  behind:`<path d="M99 84C95-16 245-16 241 84" stroke-width="8"/>
   <path d="M99 84C95-16 245-16 241 84" stroke="${paper}" stroke-width="3"/>
   ${[48,271].map((x,i)=>`<g transform="translate(${x} ${i?63:38}) rotate(${i?15:-8})"><path d="M0 26V3l23-5v22M0 10l23-5"/><ellipse cx="-5" cy="26" rx="6" ry="4" fill="currentColor"/><ellipse cx="18" cy="20" rx="6" ry="4" fill="currentColor"/></g>`).join('')}`,
  hat:`<rect x="90" y="68" width="24" height="42" rx="10" fill="${blue}"/><rect x="226" y="68" width="24" height="42" rx="10" fill="${blue}"/><path d="M99 81v16m142-16v16"/>`,
  front:`<rect x="68" y="124" width="204" height="57" rx="12" fill="${blue}"/>
   ${[109,231].map(x=>`<circle cx="${x}" cy="152" r="21" fill="${paper}"/><circle cx="${x}" cy="152" r="8"/>`).join('')}
   ${[9,15,7,22,13,6,19,11,4].map((h,i)=>`<path d="M${142+i*7} ${152-h/2}v${h}" stroke-width="3"/>`).join('')}`
 }
 case 8:return {
  behind:`<path d="M52 73q-14 16 0 34t-5 54M281 65q17 20 0 38t8 30" opacity=".8"/>
   <ellipse cx="52" cy="48" rx="21" ry="26" fill="#f69aa7" fill-opacity=".35"/>
   <ellipse cx="281" cy="43" rx="18" ry="23" fill="#ffd381" fill-opacity=".4"/>
   <path d="M40 45q0-9 8-13m223 8q1-8 7-10M78 21l5 6m9 45 6-6m149-45-5 6m19 57 6 6" stroke-width="4"/>`,
  hat:`<path d="M146 51L172 9L193 51Q170 56 146 51Z" fill="${blue}"/>
   <path d="M153 42l32-8m-24-5 18-5" stroke="#f69aa7" stroke-width="4"/>
   <circle cx="172" cy="9" r="6" fill="#ffd381"/>`,
  front:`<rect x="89" y="119" width="162" height="66" rx="9" fill="${blue}"/>
   <path d="M90 138h160M90 147h160"/><path d="M121 114v12m98-12v12" stroke-width="6"/>
   <path d="M170 175C134 155 164 146 170 158C176 146 206 155 170 175Z" stroke="none" fill="#f69aa7"/>
   <path d="M109 161h9m10 0h9m65 0h9m10 0h9m-121 11h9m10 0h9m65 0h9m10 0h9" opacity=".6"/>`
 }
 case 9:return {
  behind:`<path d="M54 53q-31-25-9-26q8 0 9 9q3-14 13-8q12 6-13 25M277 39q-23-20-7-21q6 0 7 7q3-11 10-6q9 5-10 20" fill="#f69aa7" stroke="none"/>`,
  front:`<path d="M114 180q42-30 112 0Z" fill="${blue}"/>
   ${[68,272].map((x,i)=>`<g transform="translate(${x} 125) rotate(${i?-10:10})">
    <path d="M-33 51Q-31 8 0 8Q31 8 33 51Z" fill="${blue}"/>
    <path d="M-39-10L-39-45Q-38-49-34-46L-13-31Q0-35 13-31L34-46Q39-49 39-45L39-10C64 40-64 40-39-10Z" fill="${paper}"/>
    <path d="M-32-31l1 11 9-5m54-6-1 11-9-5M-25 7l-22-3m22 8-21 4m71-9 22-3m-22 8 21 4" />
    <path d="M-23-2q6-9 12 0m22 0q6-9 12 0M-8 8q4 5 8-2q4 7 8 2"/>
    <path d="M-4 2h8L0 6Z" fill="currentColor"/>
    <path d="M-15 30l15 7 15-7v15l-15-7-15 7Z" fill="${i?'#f69aa7':'#ffd381'}"/>
   </g>`).join('')}`
 }
 default:return null
 }
}
function catArt(n){
 const sleepy=n===1,space=n===2,scene=catScene(n)
 const stripes='<path d="M155 51l4 11m11-13v16m15-14-4 11M105 93l13 5m-12 10 12 1m117-16-13 5m12 10-12 1" stroke-width="4" opacity=".45"/>'
 const eyes=(sleepy||n===3||n===7||n===9)?'<path d="M132 87q9 10 18 0m40 0q9 10 18 0"/>':
  [141,199].map(x=>'<ellipse cx="'+x+'" cy="87" rx="7" ry="9" fill="currentColor"/><circle cx="'+(x+2)+'" cy="84" r="2" fill="var(--bg)" stroke="none"/>').join('')
 const paw='<g fill="currentColor" stroke="none"><path d="M-8 5Q0-9 8 5Q12 12 0 10Q-12 12-8 5"/><ellipse cx="-10" cy="-3" rx="2.8" ry="3.6"/><ellipse cx="10" cy="-3" rx="2.8" ry="3.6"/><ellipse cx="-4" cy="-9" rx="3" ry="4"/><ellipse cx="4" cy="-9" rx="3" ry="4"/></g>'
 const front=scene?.front??(sleepy?
 '<path d="M55 182Q65 138 112 148Q149 151 176 165Q218 138 262 155Q281 162 286 182Z" fill="var(--bg)"/><path d="M74 171q47-14 92 8m18 0q38-18 79-10" opacity=".55"/>':
 '<path fill="var(--bg)" d="M79 121Q78 116 84 116H256Q262 116 261 121L247 179H93Z"/><path fill="currentColor" opacity=".1" stroke="none" d="M82 119H258L245 177H95Z"/><path d="M73 179H267L261 186H79Z" fill="var(--bg)"/><g transform="translate(170 148)">'+paw+'</g>')
 const accent=scene?.behind??(sleepy?
 '<g opacity=".9"><path d="M234 59h10l-10 11h10m8-31h14l-14 15h14m8-42h18l-18 19h18"/><path d="M62 65a20 20 0 0 1-14-33 19 19 0 0 0 24 29q-4 4-10 4Z" fill="currentColor"/></g>':
 space?'<g transform="translate(275 46) rotate(-23)"><circle r="19" fill="var(--tint)"/><ellipse rx="37" ry="7"/></g><circle cx="170" cy="87" r="86" opacity=".7"/><path d="M103 52q12-23 38-36" stroke-width="4" opacity=".6"/>':
 '<path d="M62 63H38V34H82V63H76L67 72V63Z" fill="var(--bg)"/><path d="M51 43l6 5-6 5m11 0h7"/><path d="M269 87l7-14m3 20 13-6" stroke-width="3"/>')
 return `<svg viewBox="0 0 340 206" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <g opacity=".33" stroke-width="1.25" stroke-dasharray="3 6"><ellipse cx="170" cy="105" rx="147" ry="74" transform="rotate(-13 170 105)"/><path d="M16 137H324M101 21v170m138-170v170"/></g>
 <path d="M26 186h288M54 194h18m201 0h16" opacity=".45"/>
 <path d="M83 88q0 8 8 8-8 0-8 8 0-8-8-8 8 0 8-8M298 106v10m-5-5h10M200 17v9m-4-4h8M42 123v7m-4-3h8"/>
 ${accent}
 <path d="M241 174C316 189 311 129 282 138C270 141 281 158 290 146" stroke-width="14"/>
 <path d="M241 174C316 189 311 129 282 138C270 141 281 158 290 146" stroke="var(--bg)" stroke-width="9"/>
 <path d="M109 177Q94 108 170 106Q246 108 231 177" fill="var(--tint)"/>
 <g transform="${sleepy?'translate(0 26) rotate(7 170 93)':space?'rotate(-8 170 93)':'rotate(3 170 93)'}">
 <path d="M110 73Q107 54 114 29Q117 21 127 29L149 48Q169 43 192 48L215 28Q224 20 227 34Q233 55 230 74C257 119 211 134 170 134C120 134 85 115 110 73Z" fill="var(--bg)"/>
 <path d="M119 59L121 37L137 51M204 51L220 37L221 59" fill="var(--tint)"/>
 ${stripes}${eyes}${scene?.hat||''}
 <path d="M165 95h10l-5 5Z" fill="currentColor"/><path d="M170 100q-5 12-13 3m13-3q5 12 13 3M123 103l-38-5m36 12-35 8m131-15 38-5m-36 12 35 8"/>
 <path d="M129 101h10m62 0h10" stroke="#f69aa7" opacity=".8" stroke-width="4"/>
 </g>
 ${front}
 <g fill="var(--bg)" transform="translate(0 ${sleepy?38:n===5?25:n===6?12:0})">
 <path d="M104 124c-11-2-7-19 8-19s23 17 10 20q-9 3-18-1Zm3 0v-6m8 7v-6M236 124c11-2 7-19-8-19s-23 17-10 20q9 3 18-1Zm-3 0v-6m-8 7v-6"/>
 </g></svg>`
}
function catNote(){
 return '<button type="button" class="kitten" data-act="kitten"></button>'+
  '<h1 aria-live="polite"></h1><p></p>'
}

function renderKitten(){
 const finished=catsSeen===kittenLines.length
 const picture=$('.kitten'),desk=$('.emptyDesk')
 desk.classList.toggle('outOfCats',finished)
 picture.innerHTML=finished?`<svg viewBox="0 0 340 206" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
  <path d="M35 182h270m-250 9h20m192 0h10" opacity=".4"/>
  <path d="M90 92l26-39h108l26 39" fill="var(--bg)"/>
  <path d="M90 92l-39-25 35-38 30 24m134 39 39-25-35-38-30 24" fill="var(--tint)"/>
  <path d="M90 92h160v90H90z" fill="var(--tint)"/>
  <path d="M90 92h160l22 31H68Z" fill="var(--bg)"/>
  <text x="170" y="165" font-size="34" font-weight="700" font-family="monospace" text-anchor="middle" stroke="none" fill="currentColor">404</text>
  <path d="M152 40l-8-15m26 12V14m18 26 9-15" stroke-width="4"/>
  <path d="M91 167Q31 179 48 133Q57 115 64 130" stroke-width="15"/>
  <path d="M91 167Q31 179 48 133Q57 115 64 130" stroke="var(--bg)" stroke-width="10"/>
 </svg>`:catArt(kitten)
 const action=finished?'Посмотреть ещё раз':'Ещё котика'
 picture.title=action
 picture.setAttribute('aria-label',action)
 desk.querySelector('h1').textContent=finished?'Ой, котики закончились.':kittenLines[kitten]
 desk.querySelector('p').textContent=finished?'Поможешь придумать следующего? Хватит одной фразы и идеи для рисунка.':'Держи, вот тебе хотя бы нейро-котик'
 desk.querySelector('.another').innerHTML=I('cycle')+action
 desk.querySelector('.proposeCat').textContent=finished?'Предложить котика на GitHub':'Предложить котика'
}

function emptyDesk(){
 if(!root.dataset.empty){
  const count=kittenLines.length
  kitten=(kitten+1+Math.floor(Math.random()*(kitten<0?count:count-1)))%count
  catsSeen=0
 }
 P=null;restoring=false;homeMode='';heads=[]
 delete root.dataset.home;delete root.dataset.prep
 root.dataset.empty='true'
 root.style.setProperty('--progress','0%')
 H.innerHTML=O.innerHTML=$('#rail').innerHTML=''
 document.title='Рабочий стол · SaintVenor / Конспекты ИТМО'
 theme();header();tree(false)
 R.innerHTML='<div id="line"></div><div class="emptyDesk">'+catNote()+btn('plus','Открыть материал',I('plus')+'Открыть материал <kbd>Ctrl K</kbd>')+
  (closedSet&&!tabs.length?btn('undoClose','Восстановить вкладки',I('undo')+(closedSet.ids.length===1?'Вернуть вкладку':'Вернуть вкладки · '+closedSet.ids.length)):'')+
  '<button type="button" class="another" data-act="kitten">'+I('cycle')+'Ещё котика</button>'+
  '<button type="button" class="proposeCat" data-act="proposeCat">Предложить котика</button></div>'
 renderKitten()
 top()
}
function toc(){
 let links=P.toc.map(o=>'<a href="'+hash(P.id,o.id)+'" class="chapter"><small>'+o.no+'</small><span>'+esc(o.title)+'</span></a>').join('')
 const extras=pages.filter(p=>courseKey(p)===courseKey(P)&&!lecture(p)&&p.id!==P.id).map(item).join('')
 O.innerHTML='<div class="paneltitle tocHead"><span>Содержание</span>'+btn('report','Сообщить об ошибке')+btn('hide','Закрыть',I('x'))+'</div>'+
  '<a class="totop" href="'+hash(P.id,'top')+'">'+I('up')+' Начало</a>'+links+
  (extras?'<div class="divider"></div><div class="paneltitle">По предмету</div>'+extras:'')+
  '<div class="grip" data-side="r"></div>'
 $('#rail').innerHTML=links.replaceAll('class="chapter"','class="tick"')
}

const venn='<svg class="venn" viewBox="0 0 170 116" fill="none" stroke="currentColor"><defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(32)"><path d="M1 0v5" stroke-width="2"/></pattern><clipPath id="maskA"><circle cx="62" cy="58" r="43"/></clipPath></defs><path opacity=".22" stroke-dasharray="3 3" d="M0 58h170M62 0v116M108 0v116"/><circle cx="62" cy="58" r="43" fill="currentColor" fill-opacity=".06"/><circle cx="108" cy="58" r="43" fill="currentColor" fill-opacity=".09"/><circle cx="108" cy="58" r="43" fill="url(#hatch)" clip-path="url(#maskA)"/><g font-family="Georgia" font-size="17" font-style="italic" stroke="none" fill="currentColor"><text x="36" y="52">A</text><text x="123" y="52">B</text></g></svg>'
function art(k){
 if(k==='prob')return venn
 const grid='<g stroke-dasharray="3 4" opacity=".38"><path d="M5 58H165M85 4V112"/></g>'
 let motif={
 math:'<path d="M16 89H152M35 104V11M25 17l10-7 10 7M144 84l9 5-9 5"/><path d="M40 86Q84 88 119 21L119 89H40Z" fill="url(#hatch)"/><path d="M20 86Q89 92 127 5" stroke-width="2"/><path d="M60 84v5m20-14v14m20-39v39" />',
 oop:'<g fill="currentColor" fill-opacity=".06"><path d="M85 7l50 24v54l-50 25-50-25V31Z"/><path d="M35 31l50 24 50-24-50-24Z" fill="url(#hatch)"/><path d="M85 55v55M60 43v54M110 43v54M35 58l50 24 50-24"/></g><path d="M35 85l50-26 50 26M85 59V7" stroke-dasharray="4 3"/>',
 db:'<ellipse cx="85" cy="25" rx="46" ry="16" fill="url(#hatch)"/><path d="M39 25v65a46 16 0 0 0 92 0V25M39 46a46 16 0 0 0 92 0M39 68a46 16 0 0 0 92 0"/><path d="M39 90a46 16 0 0 1 92 0" stroke-dasharray="3 4"/>',
 ai:[23,58,93].map(y=>[13,43,73,103].map(z=>'<path d="M32 '+y+'L85 '+z+' 138 '+y+'"/>').join('')).join('')+[32,85,138].map(x=>(x===85?[13,43,73,103]:[23,58,93]).map(y=>'<circle cx="'+x+'" cy="'+y+'" r="6" fill="var(--bg)"/>').join('')).join('')
 }[k]||'<path d="M27 27h42l13 13h61v58H27zM41 54h76M41 67h49M41 80h59"/>'
 return venn.slice(0,venn.indexOf('</defs>')+7)+grid+motif+'</svg>'
}


function bar(){
 let idx=courses.get(courseKey(P)).filter(p=>p.section===P.section),i=idx.indexOf(P)
 return '<div class="pager">'+[idx[i-1],idx[i+1]].map((p,j)=>p?'<a href="'+hash(p.id)+'"><small>'+(j?'Далее →':'← Назад')+'</small>'+esc(p.title)+'</a>':'<span></span>').join('')+'</div>'
}
function progress(){
 if(homeMode)return
 let i=Math.max(0,heads.findLastIndex(e=>e.getBoundingClientRect().top<R.getBoundingClientRect().top+100))
 if(R.scrollTop>0&&R.scrollHeight-R.clientHeight-R.scrollTop<3)i=heads.length-1;let percent=100*R.scrollTop/Math.max(1,R.scrollHeight-R.clientHeight)
 root.style.setProperty('--progress',percent+'%')
 $$('#rail a').forEach((e,j)=>e.classList.toggle('on',j===i))
 $$('.chapter').forEach((e,j)=>e.classList.toggle('on',j===i))
}
let lib
async function diagrams(version){
 if(!$('pre.mermaid'))return
 lib??=load(diagram)
 await lib;if(epoch!==version)return
 mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:root.dataset.dark==='true'?'dark':'neutral'})
 await mermaid.run({nodes:$$('pre.mermaid')})
}
const H=$('#home'),homeLink=()=> '#sem-'+(mem.sem||sems[0])
let homeMode=''
const offsets=mem.offsets??={},sems=[...new Set(pages.map(p=>p.sem))].sort((a,b)=>b-a)
const groups=sem=>[...courses.values()].filter(g=>g[0].sem===sem)
const types=g=>[...new Set(g.map(p=>p.section))]
const plural=(n,a,b,c)=>n+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c)
const count=n=>plural(n,'материал','материала','материалов')
function cacheHome(){offsets[homeMode]=H.scrollTop; save()}
function resume(){
 let p=by(mem.last)
 return '<a class="resume" href="'+hash(p.id)+'">'+I('book')+'<strong>Продолжить</strong><span>' +esc(short(p))+' · '+esc(file(p))+'</span>'+I('arrow')+'</a>'
}
function row(p){
 return '<a class="hfile" href="'+hash(p.id)+'"><small>'+(p.n||I('file'))+'</small><span>'+esc(p.title)+'</span>'+(p.id===mem.last?'<i>Продолжить</i>':tabs.includes(p.id)?'<i>Открыто</i>':'')+I('arrow')+'</a>'
}
const panelIcon='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><rect x="2" y="3" width="20" height="18" rx="3"/><path d="M9 3v18"/></svg>'
tabs=mem.tabs=tabs.filter(id=>lecture(by(id)))
const isStaff=a=>['Лектор','Практика','Лекции и практика','Курс'].includes(a)
function staff(k){
 if(!profiles[k])return ''
 return '<div class="staff"><div class="faculty">'+Object.entries(profiles[k]).filter(([a])=>isStaff(a)).map(([a,b])=>a==='Курс'?'<div class="provider">'+esc(b)+'</div>':'<div><small>'+esc(a)+'</small>'+esc(b)+'</div>').join('')+'</div><div class="score" data-id="'+k+'"></div></div>'
}
function about(k){
 return Object.entries(profiles[k]||{}).filter(([a])=>!isStaff(a)&&!["Оценка","Сложность"].includes(a)).map(([a,b])=>'<h3>'+esc(a)+'</h3><p>'+esc(b)+'</p>').join('')
}
function drawScore(box){
 const d=profiles[box.dataset.id]
 function meter(label,v){
  return '<div>'+label+' <strong>'+v+' / 10</strong></div><div class="marks" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<i class="'+(i<v?'lit':'')+'"></i>').join('')+'</div>'
 }
 const note=box.dataset.id==='3-ai'?'Весь курс без списывания':'Весь курс без списывания и ИИ'
 box.innerHTML='<section>'+meter('Оценка автора',Number(d.Оценка))+'</section><section>'+meter('Сложность курса',Number(d.Сложность))+'<small>'+note+'</small></section>'
}
function prepHeader(){
 if(P.textbook){$('header').replaceChildren();return}
 const others=courses.get(courseKey(P)).filter(p=>p.section===P.section)
 const last=tabs.at(-1)
 const textbook=P.section==='Экзамен'&&others.length===2&&others.find(p=>p.textbook)
 const nav=textbook?'<a href="'+hash(textbook.id)+'">К учебнику</a>':
  others.length>1?others.map(p=>'<a class="'+(p===P?'here':'')+'" href="'+hash(p.id)+'">'+esc(file(p))+'</a>').join(''):'<strong>'+esc(file(P))+'</strong>'
 $('header').innerHTML='<a class="backCourse" href="#course-'+courseKey(P)+'">'+I('arrow')+esc(short(P))+'</a><div class="studyNav">'+nav+'</div><div class="tools">'+btn('report','Сообщить об ошибке')+btn('search','Поиск по материалам · Ctrl K')+(last?'<a class="desk" aria-label="К лекциям" title="К лекциям" href="'+hash(mem.lastLecture||last)+'">'+I('book')+'</a>':'')+btn('theme','Сменить тему',I(root.dataset.dark==='true'?'sun':'moon'))+buttonAccount()+'</div>'
}
function bookTools(view,page){
 const doc=view.document,tools=doc.getElementById('readingTools')
 const base=location.href.split('#')[0]
 for(const [selector,route] of [['.itmoHome',homeLink()],['.itmoCourse','#course-'+courseKey(page)]]){
  const link=doc.querySelector(selector)
  if(link){link.href=base+route;link.target='_top'}
 }
 tools.insertAdjacentHTML('beforeend',btn('report','Сообщить об ошибке')+
  '<a download="'+esc(page.title)+'.html" title="Скачать учебник" aria-label="Скачать учебник" href="'+page.offline+'">'+I('download')+'</a>'+buttonAccount())
 tools.addEventListener('click',e=>{
  if(textbookFrame()!==view)return
  const act=e.target.closest('[data-act]')?.dataset.act
  if(act==='report')feedback(false)
  if(act==='account')accountAction(act)
 })
}
function syncFrame(){
 const doc=$('iframe')?.contentDocument
 if(doc)doc.documentElement.dataset.theme=root.dataset.dark==='true'?'dark':'light'
}
function textbookFrame(){
 const frame=$('iframe')
 return frame?.contentDocument&&frame.contentWindow.pagesTextbook?frame.contentWindow:null
}
function textbookMarks(view,page){
 if(!view)return
 const ratings={}
 for(const id of page.questions){
  const key=page.id+':'+id,value=mem.ratings[key]
  if(['know','retry','new'].includes(value))ratings[id]=value
  else if(mem.boxes[key]===true)ratings[id]='know'
 }
 view.applyPagesMarks(ratings)
}
async function wireTextbook(frame,page,key,terms){
 const view=frame.contentWindow
 await view.pagesReady
 if(!frame.isConnected||P!==page)return
 const active=()=>frame.isConnected&&P===page
 view.pagesTextbook={
  changeMark(id,value){
   if(!active()||!page.questions.includes(id)||!['know','retry','new'].includes(value))return
   storage.refresh(mem)
   mem.ratings[page.id+':'+id]=value
   save()
   textbookMarks(view,page)
  },
  theme(){
   if(!active())return
   prefs.dark=root.dataset.dark!=='true'
   save();theme();syncFrame()
  },
  type(size,leading){
   if(!active())return
   mem.size=size
   mem.leading=leading
   theme()
   save()
  },
  navigate(id){
   if(!active()||id&&!page.anchors.includes(id))return
   const url=hash(page.id,id)
   if(url!==location.hash)history.pushState(null,'',url)
   waitingForPosition=false
  },
  changePosition(value){
   if(!active()||value&&!page.anchors.includes(value.section))return
   waitingForPosition=false
   const previous=pos[page.id]
   pos[page.id]=value
   save()
   if(previous?.section!==value?.section||previous?.open!==value?.open)cloud?.changed(true)
  }
 }
 bookTools(view,page)
 view.applyPagesType(mem.size||18,mem.leading||1.7)
 textbookMarks(view,page)
 if(key){
  view.openPagesAnchor(key)
  if(terms.length){
   const section=frame.contentDocument.getElementById(key)
   if(section)reveal(section.querySelector('h2')||section,terms)
  }
 }else view.applyPagesPosition(pos[page.id])
}
function backToCourse(page){
 return '<a class="courseBack" href="#course-'+courseKey(page)+'">Вернуться к предмету</a>'
}
function wireFrame(frame,key,terms){
 const status=frame.previousElementSibling
 const page=P
 const db=page.format==='cards'
 function retry(message){
  status.classList.add('delayed')
  status.innerHTML='<span role="status">'+message+'</span>'+btn('retryFrame','Повторить загрузку','Повторить загрузку')+backToCourse(page)
 }
 if(!navigator.onLine)retry('Нет подключения к сети. Проверяем локальную копию…')
 const slow=setTimeout(()=>{
  if(status.isConnected)retry('Материал загружается дольше обычного…<br>Если включён VPN, попробуйте отключить его — так материал может загрузиться быстрее.')
 },12000)
 frame.onload=async()=>{
  const doc=frame.contentDocument
  if(!frame.isConnected)return
  if(doc?.URL==='about:blank'){if(!navigator.onLine)retry('Нет подключения к сети.');return}
  clearTimeout(slow)
  // Browsers may give each file:// document an opaque origin.
  if(page.textbook&&!doc&&location.protocol==='file:'){
   location.replace(page.offline+(key?'#'+key:''))
   return
  }
  if(!doc?.body||(db&&!doc.querySelector('#rail'))||(page.textbook&&!frame.contentWindow.pagesReady)){
   retry('Не удалось открыть материал.')
   return
  }
  // Apply the active theme before allowing the embedded page to paint.
  syncFrame()
  if(page.textbook){
   try{await wireTextbook(frame,page,key,terms)}
   catch(error){
    console.error(error)
    retry('Не удалось подключить учебник. <a href="'+page.offline+'">Открыть автономную версию</a>')
    return
   }
  }
  if(!frame.isConnected)return
  frame.style.visibility='visible'
  status.remove()
  if(page.textbook)return
  doc.addEventListener('keydown',e=>{
   if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();if(!D.open)search()}
  })
  if(!db)return
  const css=doc.createElement('style')
  css.textContent='::highlight(found){color:inherit;background:#9077fb66}.switch:has(#light),#theme{display:none!important}'
  doc.head.append(css)
  if(!doc.querySelector('#rail .brand')||!doc.querySelector('.topbar'))return
  css.textContent+='@media(min-width:901px){.foldDB{display:grid;place-items:center;border:1px solid var(--line);background:transparent;color:var(--body);border-radius:7px;width:34px;height:34px;margin-left:auto;cursor:pointer;padding:4px;flex:none}.foldDB svg{width:21px;height:21px}.foldDB:hover{background:var(--soft)}.topbar .foldDB{display:none;margin:0}.folded #rail{display:none}.folded main{margin-left:0}.folded .topbar .foldDB{display:grid}#rail .brand{padding:0;gap:8px}#rail .brand small{font-size:11px}}@media(max-width:900px){.foldDB{display:none!important}}'
  css.textContent+='@media(max-width:900px){.topbar :is(#menu,#analytics,#study,#test){min-height:42px}.topbar :is(#menu,#analytics){min-width:40px}#rail input,main input[type=search],main select{font-size:16px}}'
  const rail=doc.querySelector('#rail .brand'),bar=doc.querySelector('.topbar')
  const set=v=>{doc.documentElement.classList.toggle('folded',v);mem.dbFold=v;save()}
  for(const [target,v] of [[rail,true],[bar,false]]){
   const b=doc.createElement('button');b.className='foldDB';b.innerHTML=panelIcon;b.title=v?'Свернуть левую панель':'Развернуть левую панель';b.setAttribute('aria-label',b.title)
   b.onclick=()=>{set(v);doc.querySelector(v?'.topbar .foldDB':'#rail .foldDB').focus({preventScroll:true})}
   if(v)target.append(b);else target.prepend(b)
  }
  set(!!mem.dbFold)
  if(key?.startsWith('card-')){
   const id=key.slice(5)
   if(typeof frame.contentWindow.jump==='function')frame.contentWindow.jump(id)
   const q=doc.getElementById('c'+id)?.querySelector('.q')
   if(q)reveal(q,terms)
  }
 }
}

function homeHeader(){
 $('header').innerHTML='<div class="brand"><a class="word" href="'+homeLink()+'"><i>'+brandMark+'</i>SaintVenor<span>/ <em>Конспекты ИТМО</em></span></a></div>'+btn('search','Поиск по материалам · Ctrl K',I('search')+'<span>Поиск по конспектам</span><kbd>Ctrl K</kbd>')+'<div class="tools"><a href="https://github.com/saintvenor/ITMO-Software-Engineering" target="_blank" rel="noopener"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21v-3c-3.5 1-3.5-2-5-2.5M15 21v-3.5c0-1-.3-1.6-.8-2 3-.3 6-1.4 6-6a4.8 4.8 0 0 0-1.3-3.2c.2-1 .2-2-.2-3.2-1.4 0-2.9.9-3.7 1.4a12 12 0 0 0-6 0C8 3.9 6.7 3.2 5.3 3c-.4 1.3-.4 2.4-.2 3.3A4.8 4.8 0 0 0 3.8 9.5c0 4.6 3 5.7 6 6-.5.4-.8 1.1-.8 2"/></svg> GitHub</a>'+btn('theme','Сменить тему',I(root.dataset.dark==='true'?'sun':'moon'))+buttonAccount()+'</div>'
}
function card(g){
 const p=g[0],k=courseKey(p)
 return '<a class="strip '+p.k+'" href="#course-'+k+'"><div class="drawing">'+(covers[p.k]||'')+'</div><div><strong>'+esc(p.c)+'</strong><p>'+(notes[k]?.[0]||'')+'</p></div><small>'+(plural(g.filter(lecture).length,'конспект','конспекта','конспектов')+([...new Set(g.filter(x=>!lecture(x)).map(x=>x.section==='Экзамен'?' · экзамен':' · '+esc(file(x))))].join('')))+'</small>'+I('arrow')+'</a>'
}
function front(){
 const picker=sems.length>1?'<div class="switch">'+sems.map(n=>'<a class="'+(mem.sem===n?'current':'')+'" href="#sem-'+n+'">'+n+' семестр</a>').join('')+'</div>':''
 return '<div class="mast"><h1>Разработка ПО <span>/ Software Engineering</span></h1>'+(by(mem.last)?resume():'')+'</div><div class="courseTop"><h2>'+mem.sem+' семестр</h2>'+picker+'</div>'+groups(mem.sem).map(card).join('')
}
function detail(g){
 const p=g[0],k=courseKey(p),[,description]=notes[k]||[]
 const saved=mem.read?.[k]??(p.k==='folder'?mem.read?.[p.sem+'-folder']:null)
 const last=g.find(page=>page.id===saved)
 const sections=types(g).map(name=>{
  const docs=g.filter(x=>x.section===name)
  return '<section><h2>'+name+' <small>'+docs.length+'</small></h2>'+docs.map(row).join('')+'</section>'
 }).join('')
 return '<a class="backlink" href="'+homeLink()+'">'+I('arrow')+mem.sem+' семестр</a><div class="topic '+p.k+'"><div class="cover"><div class="banner"><div><h1>'+esc(p.c)+'</h1><p>'+(description||'')+'</p><a class="begin" href="'+hash((last||p).id)+'">'+I('book')+(last?'Продолжить · '+esc(file(last)):'Начать чтение')+'</a></div><div class="drawing">'+(covers[p.k]||'')+'</div></div>'+staff(k)+'</div><div class="columns"><div class="guide">'+about(k)+'</div><div class="lessons">'+sections+'</div></div></div>'
}
function showHome(id){
 restoring=false;delete root.dataset.prep
 const legacy=id.match(/^course-(\d+)-folder$/)
 if(legacy){
  const options=groups(legacy[1]).filter(group=>group[0].k==='folder')
  const last=by(mem.read?.[id.slice(7)])
  const selected=options.length===1?options[0]:options.find(group=>group.includes(last))
  id=selected?'course-'+courseKey(selected[0]):'sem-'+legacy[1]
  history.replaceState(null,'','#'+id)
 }
 const g=id.startsWith('course-')?courses.get(id.slice(7)):undefined
 mem.sem=g?.[0].sem||sems.find(n=>id==='sem-'+n)||sems[0]
 P=null;homeMode=id;root.dataset.home='catalog';root.style.setProperty('--progress','0%')
 T.innerHTML=R.innerHTML=O.innerHTML=$('#rail').innerHTML=''
 heads=[];theme();homeHeader()
 H.innerHTML='<div class="library">'+(g?detail(g):front())+'<footer class="credits">Спасибо всем, кто делится конспектами, проверяет решения и сообщает об ошибках. <a href="https://t.me/ZJlouVenor" target="_blank" rel="noopener">Telegram · @ZJlouVenor</a></footer></div>'
 document.title=(g?g[0].c:mem.sem+' семестр')+' · SaintVenor / Конспекты ИТМО'
 if(H.querySelector(".score"))drawScore(H.querySelector(".score"));H.scrollTop=offsets[id]||0;save()
}

// Mark only the edges that still hide part of a wide equation.
function mathEdges(e){
 const end=e.scrollWidth-e.clientWidth-e.scrollLeft
 e.classList.toggle('moreLeft',e.scrollLeft>1)
 e.classList.toggle('moreRight',end>1)
}
const mathSizes=new ResizeObserver(entries=>{
 for(const {target} of entries)mathEdges(target)
})
// Keep the existing reader alive while its replacement is in flight.
let waiting
function clearWait(){
 if(!waiting)return
 clearTimeout(waiting.timer)
 waiting.panel.remove()
 waiting=null
}
function waitForNote(page){
 const panel=document.createElement('div')
 panel.className='frameStatus noteWait'
 panel.innerHTML=I('book')+'<span role="status">Загружаем материал…</span>'+backToCourse(page)
 document.body.append(panel)
 const status=panel.querySelector('[role=status]')
 const retry=()=>{
  if(panel.querySelector('button'))return
  panel.insertAdjacentHTML('beforeend',btn('retryFrame','Повторить загрузку','Повторить загрузку'))
 }
 const state=waiting={panel,timer:setTimeout(()=>{
  status.textContent='Загрузка занимает больше времени, чем обычно. Проверьте соединение. Если включён VPN, попробуйте отключить его.'
  retry()
 },8000)}
 state.fail=()=>{
  clearTimeout(state.timer)
  status.textContent=navigator.onLine?'Не удалось загрузить материал. Проверьте соединение или отключите VPN.':'Нет подключения к сети. Можно вернуться к списку материалов.'
  retry()
 }
 panel.querySelector('a').focus({preventScroll:true})
 return state
}
async function paint(preserve=false){
 clearWait()
 mathSizes.disconnect()
 const [id,k]=location.hash.slice(1).split('/'),seq=++epoch
 const terms=chosen?.hash===location.hash?chosen.words:[]
 chosen=null
 CSS.highlights?.delete('found')
 clearTimeout(timer);remember();delete root.dataset.panel;D.close()
 if(homeMode)cacheHome()
 if(id==='workspace'){
  const source=P?.textbook?P:null
  if(source){
   const open=mem.open??={}
   open[source.sem]=open[treeKey(source)]=open[treeKey(source)+source.section]=true
   if(!mobile())prefs.noTree=false
   save()
  }
  emptyDesk()
  if(source){
   if(mobile())root.dataset.panel='tree'
   T.querySelector('a[href="'+hash(source.id)+'"]')?.scrollIntoView({block:'nearest'})
  }
  return
 }
 delete root.dataset.empty
 const target=by(id)
 if(!target){showHome(id);return}
 if(!target.interactive&&!target.body){
  const state=waitForNote(target)
  try{
   await load(target.src)
   if(typeof window.noteBodies[id]!=='string')throw Error('Нет текста материала')
  }catch(err){
   if(seq===epoch){pending.delete(target.src);state.fail()}
   return
  }
  if(seq!==epoch)return
  clearWait()
  target.body=window.noteBodies[id]
 }
 restoring=true
 delete root.dataset.prep
 homeMode='';delete root.dataset.home;H.innerHTML=''
 const reloaded=seq===1&&mem.lastLecture===id&&performance.getEntriesByType('navigation')[0]?.type==='reload'
 P=by(id);mem.sem=P.sem;mem.last=P.id;(mem.read??={})[courseKey(P)]=P.id
 if(!lecture(P))root.dataset.prep=P.format||P.k;else mem.lastLecture=P.id
 theme();if(lecture(P))header();else prepHeader()
 if(lecture(P)){closedSet=null;if(!tabs.includes(P.id))tabs.push(P.id)}
 save()
 document.title=P.title+' · SaintVenor / Конспекты ИТМО'
 if(lecture(P)){tree(!preserve&&!reloaded);toc()}else{T.innerHTML=O.innerHTML=$('#rail').innerHTML=''}
 let pager=issueButton()+bar()
 let date=P.date?new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',year:'numeric'}).format(new Date(P.date)):''
 let title='<div class="title"><div><div class="meta"><strong>'+(lecture(P)?(P.n?'Лекция '+P.n:'Лекция'):P.section)+'</strong><span>'+esc(P.c)+'</span>'+(date?'<span>'+date+'</span>':'')+'</div><h1>'+esc(P.h)+'</h1></div>'+art(P.k)+'</div>'
 R.innerHTML='<div id="line"></div>'+((P.interactive)?'<div class="frameStatus" role="status">'+I('book')+'Загружаем материал…'+backToCourse(P)+'</div><iframe style="visibility:hidden" title="'+esc(P.title)+'"></iframe>':'<article>'+title+P.body+pager+'</article>')
 if(P.interactive){
  const frame=$('iframe')
  const key=P.textbook?(k==='top'?P.anchors[0]:P.anchors.find(anchor=>anchor===k)):k
  wireFrame(frame,key,terms)
  frame.src=P.src+(P.textbook?'&pages=1':'')
 }
 if(lecture(P))top()
 $$('article a').forEach(a=>{let url=a.getAttribute('href');if(a.closest('.pager')||!url||url.includes('://'))return;let [dest,key]=url.split('#');a.href=hash(dest.replace('.html','')||P.id,key||'top')})
 $$('article h2').forEach((h,i)=>{
 const no=P.toc[i]?.no
 if(no){h.dataset.no=no;if(h.firstChild?.nodeType===3)h.firstChild.textContent=h.firstChild.textContent.replace(/^\d+\.\s+/,'')}
})
 heads=$$('article h2')
 $$('.katex-display').forEach(e=>{
  mathSizes.observe(e)
  e.onscroll=()=>mathEdges(e)
 })
 $$('article h3').forEach(h=>{if(h.innerText==='Задача')h.className='exercise'})
 $$('.question input[data-question]').forEach(e=>{
  const key=P.id+':'+e.dataset.question
  e.checked=mem.boxes[key]??e.checked
  e.onchange=()=>{mem.boxes[key]=e.checked;save()}
 })
 $$('.figure').forEach(e=>e.onclick=()=>dialog('<img class="large" alt="" src="'+e.querySelector('img').src+'">','Иллюстрация'))
 $$('.copy').forEach(e=>e.onclick=async()=>{try{await navigator.clipboard.writeText(e.closest('.snippet').querySelector('code').textContent);e.textContent='Скопировано'}catch{e.textContent='Выделите код'}setTimeout(()=>e.textContent='Копировать',1400)})
 R.scrollTop=0
 let dest=pos[P.id]
 await Promise.all([document.fonts.ready,diagrams(seq)])
 if(seq!==epoch)return
 $$('.katex-display').forEach(mathEdges)
 restoring=false
 if(k&&!preserve){
  const key=decodeURIComponent(k)
  const h=k==='top'?$('.title h1'):document.getElementById(Object.hasOwn(P.aliases||{},key)?P.aliases[key]:key)
  if(h&&R.contains(h)){
   if(terms.length&&k!=='top')reveal(h,terms)
   else if(k==='top'&&terms.length){reveal(h,terms);R.scrollTop=0}
   else if(k!=='top')h.scrollIntoView({block:'start'})
  }else restore(dest)
 }else restore(dest)
 savedScroll=k&&!preserve?null:R.scrollTop
 progress()
}
const issueBase='https://github.com/SaintVenor/ITMO-Software-Engineering/issues/new'
const publicBase='https://saintvenor.github.io/ITMO-Software-Engineering/'
function issueButton(){
 return btn('report','Сообщить об ошибке',I('report')+'Сообщить об ошибке')
}
// Match the reading position, even when the address still points to an earlier section.
function reportTargets(p){
 if(p.textbook)return {
  items:p.parts.map(([id,title])=>[id,title]),
  selected:p.parents?.[pos[p.id]?.section]??pos[p.id]?.section?.replace(/^extra-(\d+)-\d+$/,'q$1')
 }
 if(lecture(p)){
  const active=heads.findLast(h=>h.getBoundingClientRect().top<=R.getBoundingClientRect().top+100)
  return {items:p.toc.map(h=>[h.id,h.title.replace(/\\#/g,'#')]),selected:active?.id}
 }
 const items=(p.parts||[]).filter(([id])=>id.startsWith(p.interactive?'card-':'question-'))
 const doc=p.interactive?$('iframe')?.contentDocument:document
 const top=p.interactive?(doc?.querySelector('.topbar')?.getBoundingClientRect().bottom||0):R.getBoundingClientRect().top
 const bottom=p.interactive?$('iframe').clientHeight:R.getBoundingClientRect().bottom
 const visible=[],specific=[]
 for(const [id] of items){
  const el=doc?.getElementById(p.interactive?'c'+id.slice(5):id)
  if(!el)continue
  const box=el.getBoundingClientRect()
  if(!box.height||box.top>=bottom||box.bottom<=top+10)continue
  visible.push(id)
  if(p.interactive?el.open:box.top>=top-1&&box.top<=top+32)specific.push(id)
 }
 const selected=visible.length===1?visible[0]:specific.length===1?specific[0]:''
 return {items,selected}
}
function feedback(cat){
 const caption=cat?'Предложить котика':'Сообщить об ошибке'
 const note='<p class="publicNote">Обращение будет публичным. На GitHub можно проверить текст перед отправкой. Понадобится вход в аккаунт.</p>'
 const go='<a class="issueGo" target="_blank" rel="noopener noreferrer">Открыть форму на GitHub '+I('external')+'</a>'
 if(cat){
  dialog('<div class="feedback"><div class="catInvite">'+catArt(kitten)+'</div><strong>Чем займётся следующий котик?</strong><p>Придумай короткую реплику и опиши сцену. Рисовать самому не обязательно.</p>'+note+go+'</div>',caption)
  $('.issueGo').href=issueBase+'?template=cat.yml'
  return
 }
 const p=P,{items,selected}=reportTargets(p)
 const course=p.sem+' семестр · '+p.c,material=(p.n?'Л'+p.n+' · ':'')+p.h
 const field=items.length?'<label>'+(lecture(p)?'Раздел':'Вопрос')+'<span class="partPick"><span></span>'+I('arrow')+'<select id="issuePart"><option value="">Весь материал</option>'+
  items.map(([id,label])=>'<option value="'+esc(id)+'"'+(id===selected?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select></span></label>':''
 dialog('<div class="feedback"><div class="issueContext"><small>'+esc(course)+'</small><strong>'+esc(material)+'</strong>'+field+'<div class="issueDetail"></div></div>'+
  note+go+'<button type="button" class="issueCopy" aria-live="polite">Скопировать данные материала</button></div>',caption)
 const select=$('#issuePart'),copy=$('.issueCopy'),detail=$('.issueDetail')
 function update(){
  const [id,section]=items.find(([key])=>key===select?.value)||['','']
  // Deliberately exclude the current URL, search terms, selected text and reader state.
  const link=publicBase+hash(p.id,id)
  const params=new URLSearchParams({template:'correction.yml',title:'[Исправление] '+short(p)+' · '+file(p),course,material,section,link})
  $('.issueGo').href=issueBase+'?'+params
  if(select)select.parentElement.firstElementChild.textContent=section||'Весь материал'
  detail.textContent=''
  const data=[course,material,section,link].filter(Boolean).join('\n')
  copy.textContent='Скопировать данные материала'
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(data);copy.textContent='Данные скопированы'}
   catch{detail.textContent=data;detail.style.userSelect='all';copy.textContent='Выделите и скопируйте текст выше'}
  }
 }
 if(select)select.onchange=update
 update()
}


function dialog(body,label){D.setAttribute('aria-label',label);D.innerHTML='<div class="modalhead">'+label+btn('dismiss','Закрыть',I('x'))+'</div>'+body;D.showModal()}
const normalize=s=>s.toLowerCase().replaceAll('ё','е')
const aliases={тв:'prob',теорвер:'prob',тервер:'prob',бд:'db',db:'db',матан:'math',матанализ:'math',ооп:'oop',oop:'oop',ии:'ai',ai:'ai',вайбкодинг:'ai'}
const examples=['тв л03','матан стокс','ооп solid','бд рк2']
let index,chosen
function prepareIndex(){
 return pages.map(p=>({
  p,title:normalize(p.title),course:normalize(p.c),
  parts:p.parts.map(([id,label,kind,n])=>({id,label,kind,number:n??Number(label.match(/^([0-9]+)[.)]/)?.[1]),text:normalize(label)}))
 }))
}
function parseQuery(value){
 let subject,number,section,question,rk,semester
 const words=[]
 const query=normalize(value.trim()).replace(/базы данных/g,'бд').replace(/теория вероятности/g,'тв').replace(/математический анализ/g,'матан').replace(/(?:вопрос|билет)\s*№?\s*(\d+)/g,(_,n)=>{question=+n;return ' '}).replace(/(?:^|\s)(?:лекция|лекции|л)\s*№?\s*(\d+(?:\.\d+)?)/gu,' л$1')
  .replace(/(?:^|\s)(?:(\d+)\s*семестр|семестр\s*(\d+))(?=\s|$)/g,(_,a,b)=>{semester=a||b;return ' '})
  .replace(/(?:^|\s)рк\s*№?\s*(\d+)(?=\s|$)/g,(_,n)=>{rk=Number(n);section='Рубежки';return ' '})
 for(const w of query.split(/\s+/).filter(Boolean)){
  if(Object.hasOwn(aliases,w))subject=aliases[w]
  else if(['cpp','с++'].includes(w)&&pages.some(p=>normalize(p.c)==='c++'))words.push('c++')
  else if(/^л?\d+(?:\.\d+)?$/.test(w))number=Number(w.replace('л',''))
  else if(['экзамен','экз'].includes(w))section='Экзамен'
  else if(['рубежка','рубежки','рк'].includes(w))section='Рубежки'
  else words.push(w)
 }
 if(section&&number!=null){question=number;number=undefined}
 return {subject,number,section,question,rk,semester,words:[...new Set(words)]}
}
function matches(value,filter){
 index??=prepareIndex()
 const {subject,number,section,question,rk,semester,words}=parseQuery(value)
 const qnum=question??(filter&&filter!=='Лекции'?number:undefined)
 const hits=[]
 for(const {p,title,course,parts} of index){
  if((semester&&semester!==p.sem)||(rk!=null&&Number(p.rk)!==rk))continue
  if((subject&&subject!==p.k)||(section&&section!==p.section)||(filter&&filter!==p.section))continue
  if(number!=null&&qnum==null){
   const [a,b=a]=p.n?.split('–').map(Number)||[]
   if(a==null||number<a||number>b)continue
  }
  const inTitle=words.every(w=>course.includes(w)||title.includes(w))
  const phrase=words.join(' ')
  const relevant=words.filter(w=>!course.includes(w))
  if(qnum!=null&&lecture(p))continue
  if(inTitle&&qnum==null){
   const score=title===phrase?170:words.some(w=>title.includes(w))?105:70
   hits.push({p,score})
   if(!(filter&&!lecture(p)&&!words.length)&&(!lecture(p)||!relevant.length||score===170))continue
  }
  let best
  for(const part of parts){
   if(qnum!=null&&part.number!==qnum)continue
   if(!relevant.every(w=>part.text.includes(w)))continue
   const exact=part.text===phrase
   const full=part.text.includes(phrase)
   const score=(part.kind==='heading'?104:['body','code'].includes(part.kind)?32:part.kind==='extra'?53:64)+(exact?32:full?12:0)+(part.text.startsWith(words[0])?5:0)
   if(lecture(p)){
    if(inTitle&&part.kind!=='heading')continue
    if(!best||score>best.score)best={p,part,score}
   }else hits.push({p,part,score})
  }
  if(best){
   // Prefer a precise section over a second link to the same lecture.
   if(inTitle){
    if(best.score<=105||best.part.text===title)continue
    hits.pop()
   }
   hits.push(best)
  }
 }
 hits.sort((a,b)=>b.score-a.score)
 return {hits,words}
}
function spans(text,words){
 const s=normalize(text),ranges=[]
 for(const word of words){
  let i=s.indexOf(word)
  while(i>=0){
   ranges.push([i,i+word.length])
   i=s.indexOf(word,i+word.length)
  }
 }
 return ranges.sort((a,b)=>a[0]-b[0]||b[1]-a[1])
}
function marked(text,words,excerpt=false){
 const ranges=spans(text,words)
 let start=excerpt?Math.max(0,(ranges[0]?.[0]||0)-42):0
 const end=excerpt?start+150:text.length
 let html=start?'…':''
 for(const [a,b] of ranges){
  if(a<start||a>=end)continue
  html+=esc(text.slice(start,a))+'<mark>'+esc(text.slice(a,b))+'</mark>'
  start=b
 }
 return html+esc(text.slice(start,end))+(end<text.length?'…':'')
}
function hitRow({p,part},words){
 const context=(sems.length>1?p.sem+' семестр · ':'')+p.c+' · '+file(p)+(part?.kind==='code'?' · Код':'')+(part?.kind==='heading'?' · '+p.title:'')+(part?.kind==='extra'?' · Дополнительный вопрос':'')
 const heading=part&&!['body','code'].includes(part.kind)?part.label:p.title
 const snippet=['body','code'].includes(part?.kind)?'<span class="excerpt">'+marked(part.label,words,true)+'</span>':''
 return '<a href="'+hash(p.id,part?.id||'top')+'" class="'+p.k+'"><i>'+I(p.k)+'</i><span><small>'+marked(context,words)+'</small><b>'+marked(heading,words)+'</b>'+snippet+'</span>'+I('arrow')+'</a>'
}
// The on-screen keyboard can shrink the visual viewport without changing dvh.
function fitSearch(){
 const viewport=window.visualViewport
 if(!D.open||!D.querySelector('.finder'))return
 D.style.setProperty('--visible-height',(viewport?.height||innerHeight)+'px')
 D.style.setProperty('--visible-top',(viewport?.offsetTop||0)+'px')
}
window.visualViewport?.addEventListener('resize',fitSearch)
window.visualViewport?.addEventListener('scroll',fitSearch)
function search(){
 const filters=['','Лекции','Экзамен','Рубежки']
 D.innerHTML='<div class="finder"><div class="query">'+I('search')+'<input type="search" maxlength="160" autocomplete="off" spellcheck="false" autofocus aria-label="Поиск по материалам" enterkeyhint="search" placeholder="'+(innerWidth<450?'Тема или предмет':'Тема, предмет или номер лекции')+'">'+btn('dismiss','Закрыть','<kbd>Esc</kbd>'+I('x'))+'</div><div class="filters">'+filters.map(f=>'<button data-filter="'+f+'">'+(f||'Все')+'</button>').join('')+'</div><div id="results"></div><div class="hints"><kbd>↑</kbd><kbd>↓</kbd> Выбрать <kbd>Enter</kbd> Открыть <span>Ctrl F · На странице</span></div></div>'
 D.setAttribute('aria-label','Поиск по материалам')
 D.showModal()
 fitSearch()
 const input=D.querySelector('input'),box=$('#results')
 let filter='',cursor=0,links=[],terms=[]
 const controls=(list,cls)=>'<div class="'+cls+'">'+list.map(([query,label])=>'<button data-query="'+esc(query)+'">'+label+'</button>').join('')+'</div>'
 const suggestions=controls(examples.map(s=>[s,s]),'examples')
 function select(i,scroll){
  if(!links.length)return
  links[cursor]?.classList.remove('selected')
  cursor=(i+links.length)%links.length
  links[cursor].classList.add('selected')
  if(scroll)links[cursor].scrollIntoView({block:'nearest'})
 }
 function update(){
  const q=input.value.trim().slice(0,160)
  D.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(filter===b.dataset.filter)))
  if(!q&&!filter){
   const subjects=controls([...courses.values()].map(([p])=>{
    const label=short(p)+(sems.length>1?' · '+p.sem+' семестр':'')
    const query=short(p)+(sems.length>1?' '+p.sem+' семестр':'')
    return [query,I(p.k)+esc(label)]
   }),'subjects')
   const open=[...new Set([P,...tabs.map(by).reverse()])].filter(lecture).slice(0,3)
   const quick=pages.filter(p=>!lecture(p))
   const group=(label,arr)=>arr.length?'<h3>'+label+'</h3>'+arr.map(p=>hitRow({p},[]).replace('/top"','"')).join(''):''
   terms=[]
   box.innerHTML='<h3>Предметы</h3>'+subjects+group('Открытые вкладки',open)+group('Подготовка',quick)+'<h3>Примеры запросов</h3>'+suggestions
  }else{
   const {hits,words}=matches(q,filter)
   terms=words
   box.innerHTML=hits.length?'<h3 aria-live="polite">Найдено · '+hits.length+'</h3>'+hits.map(hit=>hitRow(hit,words)).join(''):'<div class="empty"><strong>Ничего не нашлось</strong><p>Попробуй другое слово или убери фильтр.</p>'+suggestions+'</div>'
  }
  links=[...box.querySelectorAll('a')]
  box.scrollTop=0;cursor=0;select(0,false)
 }
 input.oninput=update
 input.onkeydown=e=>{
  if(e.isComposing)return
  if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();select(cursor+(e.key==='ArrowDown'?1:-1),true)}
  if(e.key==='Enter'){e.preventDefault();links[cursor]?.click()}
 }
 D.querySelector('.finder').onclick=e=>{
  const b=e.target.closest('button')
  if(b?.hasAttribute('data-query')){input.value=b.dataset.query+' ';filter=''}
  else if(b?.hasAttribute('data-filter'))filter=b.dataset.filter
  else{
   const a=e.target.closest('a')
   if(a&&!e.ctrlKey&&!e.metaKey&&a.hash.includes('/'))chosen={hash:a.hash,words:terms}
   return
  }
  input.focus();update()
 }
 box.onpointermove=e=>{
  const a=e.target.closest('a')
  if(a&&e.pointerType==='mouse'&&(e.movementX||e.movementY))select(links.indexOf(a),false)
 }
 input.focus();update()
}
function reveal(el,words){
 const doc=el.ownerDocument,view=doc.defaultView
 if(el.matches('h1,h2,h3,h4')||el.offsetHeight>view.innerHeight*.65)el.scrollIntoView({block:'start'})
 else el.scrollIntoView({block:'center'})
 if(!view.CSS.highlights)return
 const walker=doc.createTreeWalker(el,NodeFilter.SHOW_TEXT)
 const highlight=new view.Highlight()
 for(let n=walker.nextNode();n;n=walker.nextNode()){
  if(n.parentElement.closest('.katex,svg,button'))continue
  for(const [a,b] of spans(n.data,words)){
   const r=doc.createRange()
   r.setStart(n,a);r.setEnd(n,b);highlight.add(r)
  }
 }
 view.CSS.highlights.set('found',highlight)
}
// Only drag the heading. The list itself keeps native vertical scrolling.
let tocDrag
O.addEventListener('pointerdown',e=>{
 if(!mobile()||!e.isPrimary||!e.target.closest('.tocHead')||e.target.closest('button'))return
 tocDrag={id:e.pointerId,y:e.clientY}
 O.setPointerCapture(e.pointerId)
})
O.addEventListener('pointermove',e=>{
 if(tocDrag?.id===e.pointerId)O.style.translate='0 '+Math.max(0,e.clientY-tocDrag.y)+'px'
})
O.addEventListener('lostpointercapture',e=>{
 if(tocDrag?.id!==e.pointerId)return
 O.style.translate=''
 tocDrag=null
})
O.addEventListener('pointerup',e=>{
 if(tocDrag?.id===e.pointerId&&e.clientY-tocDrag.y>56)delete root.dataset.panel
})
function panel(side){
 if(mobile()||(innerWidth<=1060&&side==='toc')){root.dataset.panel=root.dataset.panel===side?'':side}
 else{let key=side==='toc'?'noToc':'noTree',p=anchorPos();prefs[key]=!prefs[key];theme();save();restore(p)}
 if(side==='tree')T.querySelector('.on')?.scrollIntoView({block:'nearest'})
 if(root.dataset.panel==='toc'){
  const active=O.querySelector('.chapter.on')
  O.scrollTop=active?Math.max(0,active.offsetTop-(O.clientHeight-active.offsetHeight)/2):0
  O.querySelector('[data-act=hide]').focus({preventScroll:true})
 }
}
document.addEventListener('click',e=>{
 let a=e.target.closest('a'),act=e.target.closest('[data-act]')?.dataset.act
 if(act&&['account','login-google','login-github','sync-now','import-guest','logout'].includes(act)){accountAction(act);return}
 if(a&&a.hash&&a.pathname===location.pathname&&!e.ctrlKey&&!e.metaKey){
 e.preventDefault();D.close();delete root.dataset.panel
 if(a.closest('.tab')&&a.hash===hash(P?.id))return; if(location.hash!==a.hash)location.hash=a.hash
 else if(a.hash.includes('/'))paint()
 else if(homeMode)H.scrollTop=0;else if(!a.closest('.tab'))R.scrollTop=0
 return}
 if(e.target===D||act==='dismiss')D.close()
 if(e.target===$('#veil')||act==='hide')delete root.dataset.panel
 if(['locate','fold','unfold'].includes(act))changeTree(act)
 if(act==='proposeCat'||act==='report'){feedback(act==='proposeCat');return}
 if(act==='kitten'){
  catsSeen=(catsSeen+1)%(kittenLines.length+1)
  if(catsSeen<kittenLines.length)kitten=(kitten+1)%kittenLines.length
  renderKitten()
 }
 if(act==='retryFrame'){if(waiting)pending.delete(by(location.hash.slice(1).split('/')[0])?.src);paint();return}
 if(act==='closeAllTabs'){
  const keep=tabs.includes(P?.id)?P.id:tabs.at(-1)
  if(keep){tabs.splice(0,tabs.length,keep);save();top()}
  return
 }
 if(act==='undoClose'&&closedSet){
  tabs.push(...closedSet.ids)
  const id=closedSet.active
  closedSet=null;save()
  location.hash=hash(id)
  return
 }
 if(act==='tree'||act==='toc')panel(act)
 if(act==='theme'){prefs.dark=root.dataset.dark!=='true';save();if(homeMode){theme();homeHeader()}else if(root.dataset.prep){theme();prepHeader();syncFrame()}else paint(true)}
 if(act==='font')settings()
 if(act==='search'||act==='plus')search()
 if(act==='reset'){mem.size=18;mem.leading=1.7;applyType();D.close()}
 if(act?.startsWith('close:')){
 let id=act.slice(6);if(tabs.length===1){clearDesk();return}let idx=tabs.indexOf(id);tabs.splice(idx,1);save()
 if(P?.id===id)location.hash=hash(tabs[Math.min(idx,tabs.length-1)]);else top()
 }
})
document.onkeydown=e=>{
 if(P?.textbook&&!D.open&&(e.ctrlKey||e.metaKey)&&e.code==='KeyK'){
  e.preventDefault()
  textbookFrame()?.openTextbookSearch()
  return
 }
 if(e.key==='Escape'){delete root.dataset.panel;if(D.open){e.preventDefault();D.close()}}
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();if(!D.open)search()}
}
document.onpointerdown=e=>{
 let side=e.target.dataset.side;if(!side)return
 let p=anchorPos();e.target.setPointerCapture(e.pointerId)
 e.target.onpointermove=ev=>{prefs[side]=Math.round(Math.min(innerWidth*.28,Math.max(205,side==='l'?ev.clientX:innerWidth-ev.clientX)));theme();restore(p)}
 e.target.onlostpointercapture=()=>{e.target.onpointermove=null;save()}
}
R.onscroll=()=>{progress();clearTimeout(timer);timer=setTimeout(remember,180)}
history.scrollRestoration='manual';window.onpagehide=()=>homeMode?cacheHome():remember()
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)homeMode?cacheHome():remember()
 else {storage.retryLocal();refreshProgress()}
})
function refreshProgress(event){
 updateProgress(storage.refresh(mem,event))
}
function updateProgress(changed){
 if(!changed?.size)return
 if(P?.textbook&&(changed.has('boxes')||changed.has('ratings')))textbookMarks(textbookFrame(),P)
 if(P&&changed.has('boxes')){
  for(const e of $$('.question input[data-question]')){
   e.checked=mem.boxes[P.id+':'+e.dataset.question]??e.defaultChecked
  }
 }
 // Update links without moving the open article or rebuilding the reader.
 if(homeMode&&(changed.has('last')||changed.has('read'))){
  const group=homeMode.startsWith('course-')&&courses.get(homeMode.slice(7))
  const fragment=document.createElement('template')
  fragment.innerHTML=group?detail(group):front()
  for(const selector of ['.mast','.begin','.lessons']){
   const next=fragment.content.querySelector(selector)
   if(next)H.querySelector(selector)?.replaceWith(next)
  }
 }
}
window.addEventListener('storage',event=>refreshProgress(event))
window.addEventListener('pageshow',event=>{if(event.persisted)refreshProgress()})
window.onhashchange=()=>paint()
window.onresize=()=>{delete root.dataset.panel;progress();$('.tab.on')?.scrollIntoView({block:'nearest',inline:'nearest'})}
// Support shared lecture URLs and their original heading anchors.
const route=document.body.dataset.route
const fragment=location.hash.slice(1)
if(route&&fragment!=='workspace'&&!by(fragment.split('/')[0])&&!/^(course|sem)-/.test(fragment)){
 history.replaceState(null,'','#'+route+(fragment?'/'+fragment:''))
}else if(!fragment)history.replaceState(null,'',homeLink())
await paint()
if(enabled){
 window.addEventListener('storage',e=>{if(e.key===marker&&e.newValue)startCloud()})
 try{if(resuming||localStorage.getItem(marker))startCloud()}catch{}
}
})().catch(e=>{console.error(e);document.querySelector('main').innerText='Ошибка открытия: '+e.message})
