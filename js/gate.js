// 로그인 화면
import {$,el} from './dom.js';

const BLOCKED='이 네트워크에서는 접속이 허용되지 않습니다. 회사 네트워크에서 다시 시도하거나 개발부서에 문의하세요.';
export function why(e){
  const c=String(e?.code||'');
  if(/ip-address|referer|api-key/i.test(c+' '+(e?.message||'')))return BLOCKED;
  if(/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c))return '이메일이나 비밀번호가 맞지 않습니다.';
  if(/user-disabled/.test(c))return '사용이 중지된 계정입니다.';
  if(/too-many-requests/.test(c))return '로그인을 여러 번 시도해 잠시 막혔습니다. 조금 뒤 다시 시도하세요.';
  if(/network|unavailable|deadline/.test(c))return '인터넷 연결을 확인한 뒤 다시 시도하세요.';
  if(/resource-exhausted/.test(c))return '오늘 쓸 수 있는 무료 사용량을 넘었습니다. 내일 다시 시도하세요.';
  if(/failed-precondition|aborted|already-exists/.test(c))return '다른 저장과 겹쳤습니다. 잠시 뒤 다시 저장하세요.';
  if(/permission-denied|unauthenticated/.test(c))return '권한이 없습니다. 로그인 상태나 권한이 바뀌었을 수 있으니 새로고침해 보세요.';
  return '요청을 처리하지 못했습니다. 잠시 뒤 다시 시도하세요.';
}
function show(...k){const v=$('#view');v.hidden=false;v.replaceChildren(el('div',{id:'gate'},...k))}

// signIn(이메일, 비밀번호)이 성공할 때까지 로그인 화면을 보여 줍니다.
// 이 단계의 권한 오류는 계정 권한이 아니라 키의 IP 제한에 막힌 것이라 네트워크 안내를 보여 줍니다.
export function askLogin(signIn){return new Promise(done=>{
  const mail=el('input',{type:'email',name:'email',autocomplete:'username',required:true}),pw=el('input',{type:'password',name:'password',autocomplete:'current-password',required:true});
  const go=el('button',{type:'submit',className:'main'},'로그인'),err=el('p',{role:'alert',className:'err'});
  show(el('h1',{},'로그인'),el('p',{},'DMEC-Builder에서 쓰는 계정으로 로그인하세요.'),
    el('form',{onsubmit:async e=>{e.preventDefault();go.disabled=true;err.textContent='';try{done(await signIn(mail.value.trim(),pw.value))}catch(x){err.textContent=/permission-denied|unauthenticated/.test(String(x?.code||''))?BLOCKED:why(x);go.disabled=false;pw.select()}}},
      el('label',{},'이메일',mail),el('label',{},'비밀번호',pw),go,err));
  mail.focus()})}
