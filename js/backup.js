// 전체 백업 받기와 내용 파일 불러오기. 같은 파일 형식을 쓰고, 처음 내용을 넣을 때도 씁니다.
import {clean,okImg,drawing} from './clean.js';

const same=(a,b)=>['group','title','html'].every(k=>a[k]===b[k])&&(a.heading||a.title)===(b.heading||b.title)&&!a.editors===!b.editors&&!a.deleted===!b.deleted;
const okId=s=>/^[\w-]{1,60}$/.test(s);

export async function backup(store){
  const pages=await store.load(),{images,figures}=await store.allImages();
  const out={format:'dmec-manual',version:1,savedAt:new Date().toISOString(),pages,images,figures};
  const u=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'})),a=document.createElement('a'),d=new Date();
  a.href=u;a.download='dmec-manual-'+[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);
  return out;
}
// 파일을 검사하고, 지금 내용과 비교해 무엇이 바뀌는지 돌려줍니다. 아직 저장하지 않습니다.
export async function plan(store,text){
  let f;try{f=JSON.parse(text)}catch(e){}
  if(f?.format!=='dmec-manual'||f.version!==1||!Array.isArray(f.pages))throw new Error('매뉴얼 백업 파일이 아닙니다.');
  const now=new Map((await store.load()).map(p=>[p.id,p])),have=await store.allImages(),p={add:[],change:[],images:[],figures:[]};
  for(const x of f.pages){
    if(!/^[A-Za-z0-9-]{1,60}$/.test(x.id)||typeof x.html!=='string'||!x.title||!x.group||!Number.isFinite(x.order))throw new Error('파일에 잘못된 페이지가 있습니다: '+(x.title||x.id));
    const n={id:x.id,group:String(x.group),title:String(x.title),heading:String(x.heading||x.title),html:clean(x.html),editors:!!x.editors,deleted:!!x.deleted,order:x.order},old=now.get(x.id);
    if(!old)p.add.push({...n,rev:0});else if(!same({...old,html:clean(old.html)},n))p.change.push({...n,rev:old.rev});
  }
  for(const [id,u] of Object.entries(f.images||{})){if(!okId(id)||!okImg(u))throw new Error('파일에 잘못된 그림이 있습니다.');if(!(id in have.images))p.images.push([id,u])}
  for(const [id,s] of Object.entries(f.figures||{})){if(!okId(id)||!drawing(s))throw new Error('파일에 잘못된 그림이 있습니다.');if(!(id in have.figures))p.figures.push([id,s])}
  return p;
}
// 그림을 먼저 넣고 페이지를 넣습니다. 중간에 끊겨도 같은 파일을 다시 불러오면 남은 것만 넣습니다.
export async function apply(store,p){
  for(const [id,u] of p.images)await store.putImage(u,id);
  for(const [id,s] of p.figures)await store.putFigure(id,s);
  for(const x of [...p.add,...p.change])await store.save(x);
}
