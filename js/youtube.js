// 한 줄에 유튜브 링크만 있으면 재생 화면으로 바꿉니다. 저장되는 내용은 링크 그대로입니다.
export function youtube(u){
  let x;try{x=new URL(u.trim())}catch(e){return null}
  if(!/^https?:$/.test(x.protocol))return null;
  const host=x.hostname.replace(/^(www|m|music)\./,'');let id;
  if(host==='youtu.be')id=x.pathname.slice(1).split('/')[0];
  else if(host==='youtube.com'||host==='youtube-nocookie.com')id=x.pathname==='/watch'?x.searchParams.get('v'):x.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  if(!/^[\w-]{11}$/.test(id||''))return null;
  const t=(x.searchParams.get('t')||x.searchParams.get('start')||'').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  const start=t?(+t[1]||0)*3600+(+t[2]||0)*60+(+t[3]||0):0;
  return 'https://www.youtube-nocookie.com/embed/'+id+(start?'?start='+start:'');
}
export function playVideos(root){
  for(const p of root.querySelectorAll('p')){
    const text=p.textContent.trim(),as=p.querySelectorAll('a');
    if(as.length>1||p.querySelector('img')||(as[0]&&as[0].textContent.trim()!==text))continue;
    const url=as[0]?as[0].href:text,src=youtube(url);if(!src)continue;
    const named=text&&!/^https?:\/\//i.test(text),f=document.createElement('iframe'),fig=document.createElement('figure'),cap=document.createElement('figcaption'),a=document.createElement('a');
    f.title=named?text:'유튜브 영상';f.loading='lazy';f.referrerPolicy='strict-origin-when-cross-origin';f.allow='encrypted-media; picture-in-picture; fullscreen';f.src=src;
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=named?text:'유튜브에서 보기';
    cap.append(a);fig.className='video';fig.append(f,cap);p.replaceWith(fig);
  }
}
