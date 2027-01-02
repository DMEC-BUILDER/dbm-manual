// 허용한 태그만 남깁니다. 저장할 때와 보여 줄 때 모두 거칩니다.
const KEEP=new Set('H2 H3 P BR B STRONG I EM U CODE UL OL LI TABLE THEAD TBODY TR TH TD A BLOCKQUOTE FIGURE FIGCAPTION IMG MARK'.split(' '));
const DROP=new Set('SCRIPT STYLE META LINK TITLE HEAD IFRAME OBJECT EMBED SVG MATH TEMPLATE NOSCRIPT VIDEO AUDIO FORM INPUT BUTTON TEXTAREA SELECT'.split(' '));
export const okImg=u=>/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+\/=\s]+$/.test(u||'');
const okHref=u=>/^(https?:\/\/|mailto:|#[\w-]*$)/i.test((u||'').trim());
export function clean(html){
  const src=new DOMParser().parseFromString(html,'text/html').body,out=document.createElement('div');
  const block=/^(H2|H3|P|UL|OL|TABLE|BLOCKQUOTE|FIGURE)$/;
  const walk=(from,to)=>{for(const n of from.childNodes){
    if(n.nodeType===3){to.append(n.textContent);continue}
    if(n.nodeType!==1)continue;
    let t=n.tagName.toUpperCase();if(DROP.has(t))continue;
    if(t==='H1')t='H2';if(/^H[456]$/.test(t))t='H3';
    if(t==='DIV'&&![...n.children].some(c=>/^(DIV|P|H\d|UL|OL|TABLE|BLOCKQUOTE|FIGURE|SECTION)$/.test(c.tagName)))t='P';
    if(!KEEP.has(t)){walk(n,to);continue}
    if(t==='P'&&to.tagName==='P'){walk(n,to);continue}
    const e=document.createElement(t);
    if(t==='A'){const h=n.getAttribute('href');if(!okHref(h)){walk(n,to);continue}e.setAttribute('href',h.trim())}
    if(t==='BLOCKQUOTE')e.className=n.classList.contains('warn')?'warn':'tip';
    if(t==='FIGURE'){if(/^[\w-]+$/.test(n.dataset.figure||'')){e.dataset.figure=n.dataset.figure;to.append(e);continue}if(n.classList.contains('ph'))e.className='ph'}
    if(t==='IMG'){const id=n.dataset.img,s=n.getAttribute('src');if(id&&/^[\w-]+$/.test(id))e.dataset.img=id;else if(okImg(s))e.src=s;else continue;e.alt=n.alt||''}
    if(t==='TD'||t==='TH')for(const k of ['colspan','rowspan']){const v=+n.getAttribute(k);if(v>1&&v<50)e.setAttribute(k,v)}
    walk(n,e);to.append(e)}};
  walk(src,out);
  for(const n of [...out.childNodes])if(n.nodeType===3){if(n.textContent.trim()){const p=document.createElement('p');n.replaceWith(p);p.append(n)}else n.remove()}
  else if(!block.test(n.tagName)&&n.tagName!=='BR'){const p=document.createElement('p');n.replaceWith(p);p.append(n)}
  return out.innerHTML;
}

/* 본문 안의 선 그림(SVG)도 그리기 태그와 속성만 남깁니다. */
const SVG_TAG=new Set('svg g path rect circle ellipse line polyline polygon text tspan title'.split(' '));
const SVG_ATTR=new Set('viewBox role aria-label d x y x1 y1 x2 y2 dx dy cx cy r rx ry width height points fill fill-rule fill-opacity stroke stroke-width stroke-dasharray stroke-linecap stroke-linejoin opacity transform text-anchor'.split(' '));
const SVG_STYLE=['fill','font-size','font-weight'];
const NS='http://www.w3.org/2000/svg',okVal=v=>!/url\(|javascript:/i.test(v);
export function drawing(text){
  const src=new DOMParser().parseFromString(text||'','image/svg+xml').documentElement;
  const copy=n=>{
    if(n.nodeType===3)return document.createTextNode(n.textContent);
    if(n.nodeType!==1||!SVG_TAG.has(n.localName))return null;
    const e=document.createElementNS(NS,n.localName);
    for(const a of n.attributes)if(SVG_ATTR.has(a.name)&&okVal(a.value))e.setAttribute(a.name,a.value);
    for(const d of (n.getAttribute('style')||'').split(';')){const i=d.indexOf(':'),k=d.slice(0,i).trim(),v=d.slice(i+1).trim();if(SVG_STYLE.includes(k)&&okVal(v))e.style.setProperty(k,v)}
    for(const c of n.childNodes){const x=copy(c);if(x)e.append(x)}
    return e};
  return src.localName==='svg'?copy(src):null;
}
