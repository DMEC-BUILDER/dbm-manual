// 로컬 확인용 서버. 이 PC에서만 접속됩니다(127.0.0.1). 실행: node tools/serve.mjs [포트]
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(fileURLToPath(new URL('..',import.meta.url))),port=+process.argv[2]||8080;
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.svg':'image/svg+xml'};
// 공개 주소와 같은 하위 경로에서 열어 상대 경로가 맞는지도 함께 확인합니다.
const BASE='/dbm-manual/';
createServer(async(q,r)=>{
  try{
    const path=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(path==='/'){r.writeHead(302,{Location:BASE}).end();return}
    if(!path.startsWith(BASE))throw 0;
    const file=resolve(root,path.slice(BASE.length)||'index.html');
    if(!file.startsWith(root+sep)||file.startsWith(root+sep+'.git'+sep))throw 0;
    const body=await readFile(file);
    r.writeHead(200,{'Content-Type':TYPE[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(body);
  }catch(e){r.writeHead(404).end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log(`http://localhost:${port}${BASE}`));
