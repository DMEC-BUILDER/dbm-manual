// Firestore 저장소. 읽기·편집 권한과 rev 검사는 Firestore 보안 규칙에서도 똑같이 막습니다.
import {initializeApp} from '../vendor/firebase/firebase-app.js';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,onAuthStateChanged,signInWithEmailAndPassword,signOut} from '../vendor/firebase/firebase-auth.js';
import {getFirestore,collection,doc,getDoc,getDocs,setDoc,query,where,runTransaction,writeBatch,serverTimestamp} from '../vendor/firebase/firebase-firestore-lite.js';
import config from './config.js';
import {askLogin,why} from './gate.js';

let auth,db,me;
const at=(name,...id)=>doc(db,'manual_'+name,...id);
// 화면에 보여 줄 수 있는 말로 바꿔 다시 던집니다. 오류를 삼키지 않습니다.
const tell=async f=>{try{return await f()}catch(e){if(e.friendly)throw e;console.error(e);throw Object.assign(new Error(why(e)),{code:e.code,friendly:true})}};
const page=(id,d)=>({...d,id,at:d.at?.toMillis?.()||0});
const images=new Map();
const readImage=id=>{if(!images.has(id))images.set(id,getDoc(at('images',id)).then(s=>s.exists()?s.data().data:'').catch(e=>{images.delete(id);throw e}));return images.get(id)};
const writeImage=(id,data)=>setDoc(at('images',id),{data,uid:me.uid,at:serverTimestamp()});

export default {
  async start(){return tell(async()=>{
    if(!config.apiKey)throw Object.assign(new Error('아직 준비 중입니다.'),{friendly:true});
    const app=initializeApp(config);
    auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});db=getFirestore(app);
    await auth.authStateReady();
    const user=auth.currentUser||(await askLogin((m,p)=>signInWithEmailAndPassword(auth,m,p))).user;
    // 계정이 있으면 읽을 수 있고, 명단에 editor로 적힌 사람만 고칩니다.
    const m=(await getDoc(at('members',user.uid))).data();
    me={uid:user.uid,name:String(m?.name||user.email?.split('@')[0]||'이름 없음').slice(0,60),canEdit:m?.role==='editor'};
    // 다른 탭에서 로그아웃하면 이 탭의 본문도 닫습니다.
    onAuthStateChanged(auth,u=>{if(u?.uid!==me.uid)location.reload()});
    return me})},
  async leave(){await signOut(auth);location.reload()},
  async load(){return tell(async()=>{const c=collection(db,'manual_pages'),r=await getDocs(me.canEdit?c:query(c,where('open','==',true)));return r.docs.map(d=>page(d.id,d.data()))})},
  async save(p){return tell(()=>runTransaction(db,async t=>{
    const s=await t.get(at('pages',p.id)),old=s.exists()?s.data():null;
    if((old?.rev||0)!==(p.rev||0))throw Object.assign(new Error((old?.by||'다른 사람')+' 님이 먼저 고쳤습니다. 쓰던 글을 복사해 두고 새로고침해 주세요.'),{code:'conflict',friendly:true});
    const n={group:p.group,title:p.title,heading:p.heading||p.title,html:p.html,editors:!!p.editors,deleted:!!p.deleted,open:!p.editors&&!p.deleted,order:old?old.order:p.order,rev:(p.rev||0)+1,by:me.name,uid:me.uid};
    if(old)t.set(at('history',p.id+'_'+old.rev),{...old,page:p.id});
    t.set(at('pages',p.id),{...n,at:serverTimestamp()});
    return {...n,id:p.id,at:Date.now()}},{maxAttempts:3}))},
  async reorder(a,b){return tell(()=>{const w=writeBatch(db);for(const p of [a,b])w.update(at('pages',p.id),{order:p.order});return w.commit()})},
  async putImage(u,id='i'+Date.now().toString(36)+crypto.randomUUID().slice(0,8)){return tell(async()=>{await writeImage(id,u);images.set(id,Promise.resolve(u));return id})},
  async getImage(id){return tell(()=>readImage(id))},
  async putFigure(id,svg){return tell(()=>writeImage('fig_'+id,svg))},
  async getFigure(id){return tell(()=>readImage('fig_'+id))},
  // 백업용: 그림 전체
  async allImages(){return tell(async()=>{const r={images:{},figures:{}};for(const d of (await getDocs(collection(db,'manual_images'))).docs)d.id.startsWith('fig_')?r.figures[d.id.slice(4)]=d.data().data:r.images[d.id]=d.data().data;return r})},
  // 최근 10개만 읽습니다.
  async history(id){return tell(async()=>{const rev=(await getDoc(at('pages',id))).data()?.rev||0,k=[];for(let r=rev-1;r>0&&r>=rev-10;r--)k.push(getDoc(at('history',id+'_'+r)));return (await Promise.all(k)).filter(s=>s.exists()).map(s=>page(id,s.data()))})}
};
