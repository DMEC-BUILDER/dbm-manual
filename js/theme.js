// 다크·라이트 모드. 처음에는 PC 설정을 따르고, 버튼으로 바꾸면 이 브라우저가 기억합니다.
// 화면이 깜빡이지 않도록 본문보다 먼저 실행합니다.
(()=>{
  const KEY='dmec-manual-theme',root=document.documentElement,dark=matchMedia('(prefers-color-scheme:dark)');
  const pc=()=>dark.matches?'dark':'light',now=()=>root.dataset.theme||pc();
  try{const t=localStorage.getItem(KEY);if(t==='dark'||t==='light')root.dataset.theme=t}catch(e){}
  addEventListener('DOMContentLoaded',()=>{
    const b=document.getElementById('theme'),label=()=>{b.textContent=now()==='dark'?'라이트 모드':'다크 모드'};
    // PC 설정과 같은 쪽을 고르면 기억을 지우고 다시 PC 설정을 따릅니다.
    b.onclick=()=>{const t=now()==='dark'?'light':'dark';if(t===pc())delete root.dataset.theme;else root.dataset.theme=t;try{t===pc()?localStorage.removeItem(KEY):localStorage.setItem(KEY,t)}catch(e){}label()};
    dark.addEventListener('change',label);label();
  });
})();
