import {$,el} from './dom.js';
import {backup,plan,apply} from './backup.js';
import {clean,okImg,drawing} from './clean.js';
import {search} from './search.js';
import {youtube,playVideos} from './youtube.js';

let store;
const TEMPLATE='<p>이 기능이 무엇을 만드는지 한두 문장으로 적습니다.</p><p><b>실행 위치:</b> DMEC-Builder 탭 → [버튼 이름] → 탭 이름</p><figure class="ph"><figcaption>화면 캡처를 붙일 자리</figcaption></figure><h2>사용 순서</h2><ol><li>첫 번째로 누를 것</li><li>넣을 값</li><li>확인할 결과</li></ol><h2>입력값</h2><table><tbody><tr><th>항목</th><th>설명</th><th>예시</th></tr><tr><td>항목 이름</td><td>무엇을 뜻하는지</td><td>100</td></tr></tbody></table><h2>주의할 점</h2><blockquote class="warn"><p>자주 실수하는 것을 적습니다.</p></blockquote>';
let me={},site=null,pages=[],cur=null,editing=null,dirty=false,timer;

const plain=h=>{const b=new DOMParser().parseFromString(h.replace(/<\/(p|li|td|th|h2|h3)>/g,' $&'),'text/html').body;return b.textContent.replace(/\s+/g,' ').trim()};
function say(t,act,ms=act?9000:4500){clearTimeout(timer);const m=$('#msg');m.replaceChildren(t);if(act){const b=el('button',{type:'button',onclick:()=>{m.hidden=true;act[1]()}},act[0]);b.style.marginLeft='12px';m.append(b)}m.hidden=false;if(ms)timer=setTimeout(()=>m.hidden=true,ms)}
const head=p=>p.heading||p.title;
/* 묶음 이름에 '>'가 있으면 앞은 프로그램, 뒤는 묶음입니다. 예: 'Revit > 암거'. 없으면 모두가 함께 보는 묶음입니다. */
const split=g=>{const i=g.indexOf('>');return i<0?['',g.trim()]:[g.slice(0,i).trim(),g.slice(i+1).trim()]};
const progOf=p=>split(p.group)[0],tidy=g=>split(g).filter(Boolean).join(' > ');
const opened=new Set();
const live=()=>pages.filter(p=>!p.deleted&&(!p.editors||me.canEdit)).sort((a,b)=>a.order-b.order);

function drawList(){
  const box=$('#list'),q=$('#q').value.trim();box.replaceChildren();
  if(q){
    const hit=search(live().map(p=>({p,title:head(p)+'\n'+p.title+'\n'+p.group,text:plain(p.html)})),q);
    if(!hit.length)box.append(el('p',{},'찾는 내용이 없습니다. 다른 낱말로 검색해 보세요.'));
    for(const {p,snippet} of hit){const a=el('a',{href:'#'+p.id},head(p));if(snippet)a.append(el('small',{},snippet));box.append(a)}
    return}
  const all=live(),progs=new Map();
  for(const g of new Set(all.map(p=>p.group))){
    const [prog,name]=split(g);let to=box;
    if(prog){if(!progs.has(prog))progs.set(prog,addProgram(box,prog));to=progs.get(prog)}
    to.append(el('h4',{},name||prog));
    for(const p of all.filter(p=>p.group===g)){const a=el('a',{href:'#'+p.id},p.title);if(cur&&p.id===cur.id)a.setAttribute('aria-current','page');to.append(a)}
  }
  const gone=me.canEdit?pages.filter(p=>p.deleted):[];
  if(gone.length){box.append(el('h4',{},'휴지통'));for(const p of gone)box.append(el('a',{href:'#'+p.id},p.title))}
  if(me.canEdit)box.append(el('h4',{},'편집자 메뉴'),el('div',{className:'manage'},el('button',{type:'button',onclick:e=>saveAll(e.target)},'전체 백업'),el('button',{type:'button',onclick:openFile},'내용 파일 불러오기')));
}
/* 접고 펼 수 있는 프로그램 칸. 묶음과 페이지를 넣을 자리를 돌려줍니다. */
function addProgram(box,prog){
  const body=el('div',{className:'prog',hidden:!opened.has(prog)}),b=el('button',{type:'button','aria-expanded':String(opened.has(prog)),onclick:()=>{const on=body.hidden;body.hidden=!on;b.setAttribute('aria-expanded',String(on));on?opened.add(prog):opened.delete(prog)}},prog);
  box.append(el('h3',{},b),body);return body;
}
/* 위쪽 버전 표시. 본문과 같은 곳에 'site-version'이라는 문서로 저장하고, 목차에는 보이지 않습니다. */
const SITE='site-version';
function take(all){site=all.find(p=>p.id===SITE)||null;pages=all.filter(p=>p.id!==SITE)}
function drawVersion(){
  const t=site?site.title+' 기준':'';
  $('#ver').replaceChildren(me.canEdit?el('button',{type:'button',title:'버전 바꾸기',onclick:editVersion},t||'버전 입력'):t);
}
function editVersion(){
  const i=el('input',{value:site?.title||'v',maxLength:30,'aria-label':'버전'}),ok=el('button',{type:'submit'},'저장'),no=el('button',{type:'button',onclick:drawVersion},'취소');
  const f=el('form',{onsubmit:async e=>{e.preventDefault();let v=i.value.trim();if(/^\d/.test(v))v='v'+v;if(!/\d/.test(v)){say('버전을 적어 주세요. 예: v0.1.6');return}
    ok.disabled=no.disabled=true;
    try{site=await store.save({...(site||{id:SITE,group:'설정',heading:'버전',html:'',order:0,rev:0}),title:v});drawVersion();say('버전을 바꿨습니다.')}catch(x){ok.disabled=no.disabled=false;say(x.message||'저장하지 못했습니다.')}}},i,ok,no);
  $('#ver').replaceChildren(f);i.focus();i.select();
}
function tools(...k){$('#tools').replaceChildren(...k)}
function drawTools(){
  const k=[me.canEdit?el('span',{className:'who editor',title:'글을 고칠 수 있는 계정입니다'},el('b',{},'편집자'),' '+me.name):el('span',{className:'who'},me.name)];
  if(me.canEdit&&!editing){
    if(cur?.deleted)k.push(el('button',{type:'button',className:'main',onclick:restore},'페이지 복구'));
    else if(cur)k.push(el('button',{type:'button',className:'main',onclick:()=>edit(cur)},'편집'));
    k.push(el('button',{type:'button',onclick:newPage},'새 페이지'));
  }
  if(!editing&&store.leave)k.push(el('button',{type:'button',onclick:()=>store.leave()},'로그아웃'));
  tools(...k);
}
async function saveAll(b){b.disabled=true;try{const r=await backup(store);say('백업 파일을 만들었습니다. 페이지 '+r.pages.length+'개, 그림 '+(Object.keys(r.images).length+Object.keys(r.figures).length)+'개. 이전 버전은 들어 있지 않습니다.')}catch(e){say('백업하지 못했습니다. '+(e.message||''))}b.disabled=false}
function openFile(){
  if(editing&&dirty){say(UNSAVED);return}
  const f=el('input',{type:'file',accept:'.json,application/json'});
  f.onchange=async()=>{if(!f.files[0])return;try{
    const p=await plan(store,await f.files[0].text()),pics=p.images.length+p.figures.length;
    if(!p.add.length&&!p.change.length&&!pics){say('지금 내용과 같아서 바꿀 것이 없습니다.');return}
    say('새 페이지 '+p.add.length+'개, 내용이 바뀌는 페이지 '+p.change.length+'개, 새 그림 '+pics+'개를 넣습니다.',['넣기',async()=>{
      say('넣는 중입니다. 창을 닫지 마세요.',null,0);
      let err;try{await apply(store,p)}catch(e){err=e}
      try{take(await store.load());drawVersion()}catch(e){err=err||e}
      go(cur?.id,false);say(err?'모두 넣지 못했습니다. 같은 파일을 다시 불러오면 남은 것만 넣습니다. '+(err.message||''):'내용 파일을 넣었습니다.')}],0);
  }catch(e){say(e.message||'파일을 읽지 못했습니다.')}};
  f.click();
}
async function fill(root){
  const figs=[...root.querySelectorAll('[data-figure]')].map(async f=>{f.contentEditable='false';try{const s=drawing(await store.getFigure(f.dataset.figure));f.replaceChildren(s||'그림을 찾지 못했습니다')}catch(e){f.replaceChildren('그림을 불러오지 못했습니다')}});
  await Promise.all([...figs,...[...root.querySelectorAll('img[data-img]')].map(async i=>{try{const u=await store.getImage(i.dataset.img);if(okImg(u))i.src=u;else i.alt='그림을 찾지 못했습니다'}catch(e){i.alt='그림을 불러오지 못했습니다'}})]);
}
/* 방문 기록: 페이지를 옮길 때마다 하나씩 쌓고, 순번(idx)으로 앞뒤 어느 쪽으로 움직였는지 압니다. */
let idx=0,undoing=false,ready=false;const spots=new Map(),UNSAVED='저장하지 않은 내용이 있습니다. 먼저 저장하거나 취소하세요.';
function go(id,push=true,top=0){
  if(editing){if(dirty){say(UNSAVED);return}editing=null}
  const all=live(),p=pages.find(x=>x.id===id&&(!x.deleted||me.canEdit))||all[0];cur=p||null;if(p&&progOf(p)&&!opened.has(progOf(p))){opened.clear();opened.add(progOf(p))}
  const hash=p?'#'+p.id:'#';
  if(push&&location.hash!==hash){spots.set(idx,scrollY);history.pushState({i:++idx},'',hash)}else history.replaceState({i:idx},'',hash);
  document.title=(p?head(p)+' - ':'')+'DMEC-Builder 매뉴얼';
  const v=$('#view');v.hidden=false;v.replaceChildren();$('#side').classList.remove('open');
  if(!p){v.append(el('h1',{},'아직 페이지가 없습니다'),el('p',{},me.canEdit?'위쪽 ‘새 페이지’를 누르거나 목차의 ‘내용 파일 불러오기’로 준비한 파일을 넣으세요.':'담당자가 내용을 준비하고 있습니다.'));drawList();drawTools();return}
  const body=el('div');body.innerHTML=clean(p.html);
  body.querySelectorAll('table').forEach(t=>{const w=el('div',{className:'scroll'});t.replaceWith(w);w.append(t)});
  body.querySelectorAll('a[href^=http]').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'});
  playVideos(body);
  v.append(el('p',{className:'crumb'},split(p.group).filter(Boolean).join(' › ')+(p.by&&!store.preview?' · '+new Date(p.at).toLocaleDateString('ko-KR')+' '+p.by+' 수정':'')),el('h1',{},head(p)),body);
  const i=all.indexOf(p);if(i>=0){
    // 다른 프로그램의 페이지로는 이어 주지 않습니다.
    const near=x=>x&&(!progOf(x)||!progOf(p)||progOf(x)===progOf(p))?x:null,prev=near(all[i-1]),next=near(all[i+1]),n=el('div',{className:'pager'});
    n.append(prev?el('a',{href:'#'+prev.id},'← '+head(prev)):el('span'),next?el('a',{href:'#'+next.id},head(next)+' →'):el('span'));v.append(n)}
  fill(body);drawList();drawTools();scrollTo(0,top);
}
function newPage(){edit({id:'p'+Date.now().toString(36),group:cur?.group||'시작하기',title:'',heading:'',order:(cur?.order||0)+0.5+Math.random()/10,rev:0,html:TEMPLATE,isNew:true})}
async function restore(){try{const n=await store.save({...cur,deleted:false});Object.assign(cur,n);go(cur.id);say('페이지를 복구했습니다.')}catch(e){say('복구하지 못했습니다. '+(e.message||''))}}

function shrink(from){return new Promise((ok,no)=>{const u=typeof from==='string'?from:URL.createObjectURL(from),i=new Image();i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('그림 파일을 읽지 못했습니다.'))};i.onload=()=>{URL.revokeObjectURL(u);let w=Math.min(1600,i.naturalWidth);for(let n=0;n<8;n++){const c=el('canvas');c.width=w;c.height=Math.round(i.naturalHeight*w/i.naturalWidth);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);for(const q of [.88,.75,.6]){const d=c.toDataURL('image/webp',q);if(d.length<880000)return ok(d)}w=Math.round(w*.75)}no(new Error('그림이 너무 큽니다.'))};i.src=u})}
function edit(p){
  editing=structuredClone(p);dirty=!!p.isNew;const v=$('#view');v.hidden=false;
  const mark=()=>dirty=true,title=el('input',{value:p.title,maxLength:60,oninput:mark}),big=el('input',{value:p.heading||p.title,maxLength:80,oninput:mark}),group=el('input',{value:p.group,maxLength:30,oninput:mark,list:'groups',title:'프로그램 > 묶음으로 적습니다. 예: Revit > 암거'});
  const dl=el('datalist',{id:'groups'},...[...new Set(pages.map(x=>x.group))].map(g=>el('option',{value:g})));
  const ed=el('div',{id:'edit',contentEditable:'true',role:'textbox','aria-multiline':'true','aria-label':'본문',oninput:mark});ed.innerHTML=clean(p.html);
  const file=el('input',{type:'file',accept:'image/*',multiple:true,hidden:true});
  let sel=null;const keep=()=>{const s=getSelection();if(s.rangeCount&&ed.contains(s.anchorNode))sel=s.getRangeAt(0).cloneRange()};
  const back=()=>{ed.focus();const s=getSelection();if(sel&&ed.contains(sel.startContainer)){s.removeAllRanges();s.addRange(sel)}else{s.selectAllChildren(ed);s.collapseToEnd()}};
  const cmd=(c,a)=>{back();document.execCommand(c,false,a);keep();mark()};
  const up=t=>{let n=getSelection().anchorNode;while(n&&n!==ed){if(n.tagName===t)return n;n=n.parentNode}return null};
  const topBlock=()=>{let n=getSelection().anchorNode;if(!n||n===ed)return null;while(n&&n.parentNode!==ed)n=n.parentNode;return n};
  const addBlock=(node)=>{back();const b=topBlock();if(b&&b.className==='ph'&&node.tagName==='FIGURE')b.replaceWith(node);else if(b)b.after(node);else ed.append(node);let nx=node.nextElementSibling;if(!nx){nx=el('p',{},el('br'));node.after(nx)}const r=document.createRange();r.selectNodeContents(nx);r.collapse(true);sel=r;back();mark()};
  const addImgs=async fs=>{for(const f of fs)try{const cap=el('figcaption',{},'그림 설명');addBlock(el('figure',{},el('img',{src:await shrink(f),alt:''}),cap))}catch(e){say(e.message)}};
  file.onchange=()=>{addImgs([...file.files]);file.value=''};
  ed.addEventListener('keyup',keep);ed.addEventListener('mouseup',keep);
  ed.addEventListener('paste',e=>{const c=e.clipboardData,h=c.getData('text/html'),imgs=[...c.files].filter(f=>f.type.startsWith('image/'));e.preventDefault();keep();
    if(imgs.length&&!plain(h||'')){addImgs(imgs);return}
    const u=c.getData('text/plain').trim();if(!h&&/^https?:\/\/\S+$/i.test(u)&&getSelection().isCollapsed)document.execCommand('insertHTML',false,el('p',{},el('a',{href:u},u)).innerHTML);else if(h)document.execCommand('insertHTML',false,clean(h));else document.execCommand('insertText',false,c.getData('text/plain'));mark();keep()});
  ed.addEventListener('dragover',e=>e.preventDefault());
  ed.addEventListener('drop',e=>{const fs=[...e.dataTransfer.files].filter(f=>f.type.startsWith('image/'));e.preventDefault();if(fs.length)addImgs(fs)});
  const btn=(t,f,tip)=>el('button',{type:'button',title:tip||t,onmousedown:e=>e.preventDefault(),onclick:f},t);
  const box=(k)=>{back();const q=up('BLOCKQUOTE');if(q){if(q.className===k){q.replaceWith(...q.childNodes)}else q.className=k;mark();return}const b=el('blockquote',{className:k},el('p',{},k==='warn'?'주의할 점을 적으세요.':'알아 두면 좋은 점을 적으세요.'));addBlock(b)};
  const linkIn=el('input',{type:'url',placeholder:'https:// 주소를 붙여 넣으세요','aria-label':'링크 주소'}),linkRow=el('div',{hidden:true},linkIn,btn('넣기',()=>{const u=linkIn.value.trim();if(!/^https?:\/\//i.test(u)){say('https://로 시작하는 주소를 넣으세요.');return}back();const s=getSelection();if(s.isCollapsed&&youtube(u)){addBlock(el('p',{},el('a',{href:u},u)));say('영상 링크를 넣었습니다. 저장하면 재생 화면으로 보입니다.')}else if(s.isCollapsed){const a=el('a',{href:u},u);s.getRangeAt(0).insertNode(a);s.collapse(a,1)}else document.execCommand('createLink',false,u);linkIn.value='';linkRow.hidden=true;keep();mark()}));
  linkIn.style.flex='1';
  const old=el('div',{hidden:true});
  const tableOp=(what)=>{back();const c=up('TD')||up('TH');if(!c){say('먼저 표 안의 칸을 누르세요.');return}const r=c.parentNode,t=r.closest('table'),i=c.cellIndex;
    if(what==='row'){const n=el('tr');for(let k=0;k<r.cells.length;k++)n.append(el('td',{},el('br')));r.after(n)}
    if(what==='col')for(const x of t.rows)x.cells[Math.min(i,x.cells.length-1)].after(el(x.cells[0].tagName==='TH'?'th':'td',{},el('br')));
    if(what==='delrow'){t.rows.length>1?r.remove():t.remove()}
    if(what==='delcol'){if(r.cells.length<2)t.remove();else for(const x of t.rows)x.cells[i]?.remove()}
    mark()};
  const tbl=el('div',{hidden:true},btn('새 표',()=>{const t=el('table');t.innerHTML='<tbody><tr><th>항목</th><th>설명</th></tr><tr><td><br></td><td><br></td></tr></tbody>';addBlock(t)}),btn('줄 추가',()=>tableOp('row')),btn('칸 추가',()=>tableOp('col')),btn('줄 삭제',()=>tableOp('delrow')),btn('칸 삭제',()=>tableOp('delcol')));
  const save=el('button',{type:'button',className:'main'},'저장');
  save.onclick=async()=>{
    if(!title.value.trim()||!tidy(group.value)){say('목차 이름과 묶음을 먼저 적어 주세요.');title.focus();return}
    save.disabled=stop.disabled=true;ed.contentEditable='false';save.textContent='저장 중';
    try{
      for(const i of ed.querySelectorAll('img:not([data-img])')){if(!okImg(i.src)){i.remove();continue}let u=i.src;if(u.length>=880000)u=await shrink(u);i.dataset.img=await store.putImage(u)}
      const c=ed.cloneNode(true);c.querySelectorAll('[data-figure]').forEach(f=>f.innerHTML='');
      const {isNew,...base}=editing,n=await store.save({...base,title:title.value.trim(),heading:big.value.trim()||title.value.trim(),group:tidy(group.value),html:clean(c.innerHTML)});
      const k=pages.findIndex(x=>x.id===n.id);k>=0?pages[k]=n:pages.push(n);editing=null;dirty=false;go(n.id);say(store.preview?'저장했습니다. 미리보기라서 이 브라우저에만 남습니다.':'저장했습니다. 모두에게 바로 보입니다.');
    }catch(e){save.disabled=stop.disabled=false;ed.contentEditable='true';save.textContent='저장';say(e.message||'저장하지 못했습니다. 다시 눌러 주세요.')}};
  const stop=el('button',{type:'button',onclick:()=>{if(dirty&&stop.dataset.sure!=='1'){stop.dataset.sure='1';stop.textContent='고친 내용 버리기';return}editing=null;dirty=false;go(cur?.id)}},'취소');
  const move=async d=>{const a=live().filter(x=>x.group===p.group),i=a.findIndex(x=>x.id===p.id),o=a[i+d];if(!o){say('이 묶음에서 더 옮길 곳이 없습니다.');return}const me2=pages.find(x=>x.id===p.id);[me2.order,o.order]=[o.order,me2.order];editing.order=me2.order;try{await store.reorder(me2,o);drawList();say('순서를 바꿨습니다.')}catch(e){[me2.order,o.order]=[o.order,me2.order];editing.order=me2.order;say('순서를 바꾸지 못했습니다.')}};
  const del=el('button',{type:'button',onclick:async()=>{if(del.dataset.sure!=='1'){del.dataset.sure='1';del.textContent='휴지통으로 옮기기';return}try{const n=await store.save({...pages.find(x=>x.id===p.id),deleted:true});pages[pages.findIndex(x=>x.id===p.id)]=n;editing=null;dirty=false;cur=null;go();say('휴지통으로 옮겼습니다.',['되돌리기',()=>{cur=n;restore()}])}catch(e){say('옮기지 못했습니다. '+(e.message||''))}}},'삭제');
  const hist=btn('이전 버전',async()=>{old.hidden=!old.hidden;if(old.hidden)return;old.replaceChildren('불러오는 중');try{const h=await store.history(p.id);old.replaceChildren(...(h.length?h.map(x=>btn(new Date(x.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})+(x.by?' '+x.by:''),()=>{ed.innerHTML=clean(x.html);fill(ed);title.value=x.title;big.value=x.heading||x.title;mark();say('예전 내용을 불러왔습니다. 저장을 눌러야 반영됩니다.')})):['아직 이전 버전이 없습니다.']))}catch(e){old.replaceChildren('이전 버전을 불러오지 못했습니다.')}});
  const bar=el('div',{id:'bar'},
    el('div',{},save,stop,...(p.isNew?[]:[hist,btn('위로',()=>move(-1),'목차에서 위로'),btn('아래로',()=>move(1),'목차에서 아래로'),del])),old,
    el('div',{},el('label',{},'목차 이름',title),el('label',{},'큰 제목',big),el('label',{},'묶음',group),dl),
    el('div',{},btn('제목',()=>cmd('formatBlock',(back(),up('H2'))?'P':'H2')),btn('작은 제목',()=>cmd('formatBlock',(back(),up('H3'))?'P':'H3')),btn('굵게',()=>cmd('bold')),btn('번호 목록',()=>cmd('insertOrderedList')),btn('점 목록',()=>cmd('insertUnorderedList')),btn('그림',()=>{keep();file.click()}),btn('링크',()=>{keep();linkRow.hidden=!linkRow.hidden;if(!linkRow.hidden)linkIn.focus()}),btn('표',()=>{tbl.hidden=!tbl.hidden}),btn('팁 상자',()=>box('tip')),btn('주의 상자',()=>box('warn')),file),linkRow,tbl);
  v.replaceChildren(bar,ed);fill(ed);drawTools();scrollTo(0,0);try{document.execCommand('defaultParagraphSeparator',false,'p');document.execCommand('styleWithCSS',false,false)}catch(e){}
  if(p.isNew)title.focus();
}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();if(!ready||a.closest('#edit'))return;const fromSearch=a.closest('#list')&&$('#q').value;go(a.getAttribute('href').slice(1));if(fromSearch&&!editing){$('#q').value='';drawList()}});
$('#q').oninput=()=>{$('#side').classList.toggle('open',!!$('#q').value);drawList()};
$('#menu').onclick=()=>$('#side').classList.toggle('open');
addEventListener('beforeunload',e=>{if(editing&&dirty)e.preventDefault()});
history.scrollRestoration='manual';
addEventListener('popstate',e=>{
  if(undoing){undoing=false;return}
  if(!ready)return;
  const to=e.state?.i??idx+1;
  if(editing&&dirty){say(UNSAVED);if(to!==idx){undoing=true;history.go(idx-to)}return}
  spots.set(idx,scrollY);idx=to;go(location.hash.slice(1),false,spots.get(to)||0);
});
const LOCAL=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
async function boot(){
  // 로컬에서는 미리보기 저장소를 씁니다. 로컬에서 Firestore를 시험하려면 주소에 ?firebase를 붙입니다.
  const preview=LOCAL&&!new URLSearchParams(location.search).has('firebase');
  store=(await import(preview?'./store-preview.js':'./store-firestore.js')).default;
  idx=history.state?.i||0;me=await store.start();take(await store.load());drawVersion();document.documentElement.classList.add('js');ready=true;go(location.hash.slice(1)||'home',false)}
boot().catch(e=>{console.error(e);const v=$('#view');v.hidden=false;v.replaceChildren(el('h1',{},'매뉴얼을 열지 못했습니다'),el('p',{},e.message||'새로고침해 주세요.'))});
