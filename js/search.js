// 검색: 띄어쓰기·가운뎃점·하이픈과 대소문자를 무시하고, 같은 뜻의 낱말도 찾습니다.
// 같은 말을 더하려면 아래 묶음에 적으세요.
const SAME=[
  ['skew','스큐'],
  ['슬래브','슬라브','slab'],
  ['브래킷','브라켓','브래켓','브라킷','bracket'],
  ['엑셀','excel'],
  ['헌치','haunch'],
  ['레빗','revit'],
  ['버림콘크리트','버림콘'],
];
const SKIP=/[\s·・\-‐-―'"‘’“”()[\]]/;

// 비교용 글과, 각 글자의 원래 위치를 함께 만듭니다.
function squash(s){
  let t='';const at=[];
  for(let i=0;i<s.length;i++){if(SKIP.test(s[i]))continue;for(const c of s[i].toLowerCase()){t+=c;at.push(i)}}
  return {t,at};
}
function variants(q){
  const out=new Set([q]);
  for(const g of SAME)for(const v of [...out])for(const w of g)if(v.includes(w)){for(const x of g)out.add(v.replaceAll(w,x));break}
  return [...out];
}
// items: [{title, text, ...}] → 맞는 항목에 snippet을 붙여 돌려줍니다. 이어진 말이 맞는 쪽이 먼저 나옵니다.
export function search(items,query){
  query=query.normalize('NFC');
  const whole=squash(query).t;if(!whole)return [];
  const qs=variants(whole),words=query.split(/\s+/).map(w=>squash(w).t).filter(Boolean).map(variants);
  const hits=[];
  for(const it of items){
    const text=it.text.normalize('NFC'),b=squash(text),h=squash(it.title.normalize('NFC')).t;
    const find=vs=>{for(const v of vs){const i=b.t.indexOf(v);if(i>=0)return i}return -1};
    const inTitle=vs=>vs.some(v=>h.includes(v));
    let i=find(qs),rank=inTitle(qs)?0:i>=0?1:2;
    if(rank===2){if(words.length<2||!words.every(w=>inTitle(w)||find(w)>=0))continue;i=words.map(find).find(x=>x>=0)??-1}
    let snippet='';
    if(i>=0){const p=b.at[i],s=Math.max(0,p-18),e=p+42;snippet=(s?'…':'')+text.slice(s,e)+(e<text.length?'…':'')}
    hits.push({...it,snippet,rank});
  }
  return hits.sort((a,b)=>a.rank-b.rank);
}
