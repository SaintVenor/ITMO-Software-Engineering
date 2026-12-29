import {initializeApp} from 'firebase/app'
import {getAuth,onAuthStateChanged,GoogleAuthProvider,GithubAuthProvider,signInWithPopup,linkWithPopup,signOut,connectAuthEmulator} from 'firebase/auth'
import {getFirestore,doc,onSnapshot,runTransaction,connectFirestoreEmulator} from 'firebase/firestore'

// Only the stable part of a reading position travels between screens.
function portable(records,pages){
 const result={}
 for(const [key,record] of Object.entries(records)){
  const [field,id,q,...extra]=key.split(':')
  if(extra.length||!record||!Number.isSafeInteger(record.updatedAt)||record.updatedAt<1)continue
  let value=record.value
  const p=pages.find(p=>p.id===id)
  if(field==='ratings'){
   if(!p?.textbook||!p.questions.includes(q)||!['know','retry','new'].includes(value))continue
  }else if(field==='boxes'){
   if(p?.interactive||!q||!p?.questions?.includes(q)||typeof value!=='boolean')continue
  }else if(field==='pos'){
   if(!p||(p.interactive&&!p.textbook)||q!==undefined)continue
   if(value!==null){
    if(typeof value?.section!=='string'||!Number.isFinite(value.fraction))continue
    const {section,fraction,question,within}=value
    if(p.textbook&&!p.anchors.includes(section))continue
    value={section,fraction:Math.max(0,Math.min(1,fraction))}
    if(p.textbook){
     value.open=record.value.open===true
     value.top=record.value.top===true
    }
    if(typeof question==='string'&&question.startsWith('question-')&&p.questions?.includes(question.slice(9))&&Number.isFinite(within)){
     value.question=question
     value.within=Math.max(0,Math.min(1,within))
    }
   }
  }else if(field==='read'||key==='last'||key==='lastLecture'){
   const page=pages.find(p=>p.id===value)
   if(!page)continue
   const legacy=page.sem+'-'+page.k
   if(field==='read'&&key!=='read:'+(page.courseKey||legacy)&&key!=='read:'+legacy)continue
   if(key==='lastLecture'&&page.section!=='Лекции'&&!page.n)continue
  }else continue
  result[key]={value,updatedAt:record.updatedAt}
 }
 return result
}
function newer(a,b){
 return !b||a.updatedAt>b.updatedAt||
  a.updatedAt===b.updatedAt&&JSON.stringify(a.value)>JSON.stringify(b.value)
}
function delta(from,to){
 return Object.fromEntries(Object.entries(from).filter(([k,v])=>newer(v,to[k])))
}
function unpack(data){
 if(!data)return {}
 if(data.version!==1||!data.records||Array.isArray(data.records)||typeof data.records!=='object')throw Error('format')
 return data.records
}
export function connect({config,emulator,pages,select,read,accept,status}){
 const app=initializeApp(config,'itmo-reader')
 const auth=getAuth(app),db=getFirestore(app)
 if(emulator){
  connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
  connectFirestoreEmulator(db,'127.0.0.1',8080)
 }
 let session=null
 const live=s=>session===s&&auth.currentUser?.uid===s.uid
 const report=(s,text)=>{if(live(s))status(s.user,s.error||text)}
 const local=()=>portable(read(),pages)
 function fail(s,error,listener=false){
  if(!live(s))return
  s.ready=false
  s.again=false
  clearTimeout(s.timer)
  s.timer=null
  if(listener)s.disconnected=true
  const temporary=['unavailable','aborted','deadline-exceeded','internal','unknown','cancelled'].includes(error.code)
  s.blocked=!temporary||s.retry>=60000
  s.error=error.code==='resource-exhausted'?'Лимит синхронизации исчерпан · повторите позже':
   ['permission-denied','unauthenticated'].includes(error.code)?'Нет доступа к синхронизации':
   s.blocked?'Синхронизация недоступна · повторите вручную':'Нет соединения · повторим позже'
  report(s,s.error)
  if(!s.blocked){
   schedule(s,s.retry)
   s.retry=Math.min(60000,s.retry*2)
  }
 }
 function schedule(s,delay){
  if(!live(s)||s.blocked)return
  const due=Date.now()+delay
  if(s.timer&&s.due<=due)return
  clearTimeout(s.timer)
  s.due=due
  s.timer=setTimeout(()=>{s.timer=null;flush(s)},delay)
 }
 function ingest(s,data){
  if(!live(s))return
  const remote=portable(unpack(data),pages)
  const here=local()
  accept(delta(remote,here))
  s.remote=remote
  s.ready=true
  s.error=''
  s.blocked=false
  s.retry=2000
  if(Object.keys(delta(here,remote)).length)schedule(s,0)
  else report(s,'Синхронизировано')
 }
 async function flush(s){
  if(!live(s)||s.blocked)return
  if(s.disconnected)listen(s)
  if(s.busy){s.again=true;return}
  if(!navigator.onLine){report(s,'Нет сети · изменения на устройстве');return}
  let pending
  try{pending=delta(local(),s.remote)}catch{report(s,'Проверьте локальное хранилище');return}
  if(!Object.keys(pending).length&&s.ready){report(s,'Синхронизировано');return}
  s.started=s.generation
  s.busy=true
  report(s,'Синхронизация…')
  try{
   const data=await runTransaction(db,async tx=>{
    const snapshot=await tx.get(s.ref)
    if(!live(s))throw Error('session')
    const records=unpack(snapshot.data())
    const patch=delta(pending,portable(records,pages))
    const next={version:1,records:{...records,...patch}}
    if(Object.keys(patch).length)tx.set(s.ref,next)
    return next
   })
   if(live(s)&&s.generation===s.started)ingest(s,data)
  }catch(error){
   if(s.generation===s.started)fail(s,error)
  }finally{
   s.busy=false
   if(live(s)&&s.again){s.again=false;schedule(s,0)}
  }
 }
 function changed(fast){
  const s=session
  if(!s||!live(s)||s.error)return
  report(s,navigator.onLine?'Есть изменения на устройстве':'Нет сети · изменения на устройстве')
  if(s.busy){s.again=true;return}
  schedule(s,fast?200:60000)
 }
 function listen(s){
  s.stop?.()
  s.disconnected=false
  s.ready=false
  ++s.generation
  const revision=++s.listener
  s.stop=onSnapshot(s.ref,{includeMetadataChanges:true},snap=>{
   if(!live(s)||revision!==s.listener||snap.metadata.hasPendingWrites)return
   if(snap.metadata.fromCache){s.ready=false;report(s,'Ждём соединения');return}
   s.generation++
   try{ingest(s,snap.data())}catch(error){fail(s,error)}
  },error=>{
   if(!live(s)||revision!==s.listener)return
   s.generation++
   fail(s,error,true)
  })
 }
 onAuthStateChanged(auth,user=>{
  if(session){session.stop?.();clearTimeout(session.timer)}
  session=null
  select(user?.uid||'')
  if(!user){status(null,'');return}
  const s=session={user,uid:user.uid,ref:doc(db,'readers',user.uid),remote:{},listener:0,generation:0,retry:2000}
  report(s,navigator.onLine?'Подключение…':'Нет сети · изменения на устройстве')
  listen(s)
 })
 function retry(){
  if(!session)return
  session.blocked=false
  session.retry=2000
  listen(session)
  schedule(session,0)
 }
 window.addEventListener('online',()=>{if(!session?.blocked)retry()})
 window.addEventListener('offline',()=>{if(session)report(session,'Нет сети · изменения на устройстве')})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)flush(session)})
 return {
  changed,retry,
  async login(id){
   const provider=id==='github'?new GithubAuthProvider():new GoogleAuthProvider()
   if(auth.currentUser){
    const res=await linkWithPopup(auth.currentUser,provider)
    if(session&&live(session)){session.user=res.user;report(session,'Способ входа добавлен')}
   }else await signInWithPopup(auth,provider)
  },
  async logout(){
   if(session&&navigator.onLine)await Promise.race([flush(session),new Promise(resolve=>setTimeout(resolve,2000))])
   await signOut(auth)
  },
  importGuest(){
   if(!session||!live(session))return
   accept(delta(portable(read(true),pages),local()))
   changed(true)
  }
 }
}
