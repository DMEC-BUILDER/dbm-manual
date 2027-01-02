export const $=s=>document.querySelector(s);
export const el=(t,a={},...k)=>{const e=document.createElement(t);for(const x in a)x.startsWith('on')?e[x]=a[x]:x in e&&x!=='list'?e[x]=a[x]:e.setAttribute(x,a[x]);e.append(...k);return e};
