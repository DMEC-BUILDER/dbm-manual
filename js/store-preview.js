// 로컬 테스트용 저장소: 이 브라우저 안에만 저장합니다. 공개 주소에서는 쓰지 않습니다.
// 처음 내용은 _private/seed.json에서 읽습니다. 주소에 ?reset을 붙이면 처음 상태로 돌아갑니다.
const KEY='dmec-manual-preview';
let seed;
const read=()=>{const s=localStorage.getItem(KEY);return s?JSON.parse(s):{pages:structuredClone(seed.pages),images:{...seed.images},figures:{...seed.figures},history:{}}};
const write=d=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){throw new Error('저장하지 못했습니다. 이 브라우저의 저장 공간이 부족하거나 막혀 있습니다.')}};
export default {preview:true,
  async start(){
    if(new URLSearchParams(location.search).has('reset')){localStorage.removeItem(KEY);history.replaceState(history.state,'',location.pathname+location.hash)}
    const r=await fetch('_private/seed.json',{cache:'no-store'});
    seed=r.ok?await r.json():{pages:[],images:{},figures:{}};
    return {name:'미리보기',canEdit:true};
  },
  async load(){return read().pages},
  // rev가 다르면 그사이 다른 곳에서 저장한 것이므로 덮어쓰지 않습니다.
  async save(p){
    const d=read(),i=d.pages.findIndex(x=>x.id===p.id),old=d.pages[i];
    if((old?.rev||0)!==(p.rev||0))throw Object.assign(new Error((old?.by||'다른 사람')+' 님이 먼저 고쳤습니다. 쓰던 글을 복사해 두고 새로고침해 주세요.'),{code:'conflict'});
    if(old){const h=d.history[p.id]=d.history[p.id]||[];h.unshift({...old,at:old.at||Date.now()});h.length=Math.min(h.length,10)}
    const n={...p,order:old?old.order:p.order,rev:(p.rev||0)+1,by:'미리보기',at:Date.now()};
    if(old)d.pages[i]=n;else d.pages.push(n);
    write(d);return n;
  },
  async reorder(a,b){const d=read();for(const p of [a,b])d.pages.find(x=>x.id===p.id).order=p.order;write(d)},
  async putImage(u,id='i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)){const d=read();d.images[id]=u;write(d);return id},
  async getImage(id){return read().images[id]},
  async putFigure(id,svg){const d=read();d.figures[id]=svg;write(d)},
  async getFigure(id){return read().figures[id]||''},
  async allImages(){const d=read();return {images:d.images,figures:d.figures}},
  async history(id){return read().history[id]||[]}
};
