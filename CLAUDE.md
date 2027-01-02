# DMEC-Builder 매뉴얼 웹사이트

Revit 애드인 DMEC-Builder의 사용자 매뉴얼. 담당자들이 화면에서 바로 고치는 정적 사이트다.
**이 레포는 public이다.** 코드만 넣고 매뉴얼 본문은 넣지 않는다.

## 레포에 넣지 않는 것
- 매뉴얼 본문, 그림, 이전 버전. Firestore에만 저장한다. 로컬 초기 데이터는 `_private/`에 두고 `.gitignore`로 막는다. commit 이력에 한 번도 남으면 안 된다.
- 이메일, 편집자 명단, 비밀번호, 서비스 계정 키.
- 개인 PC 경로, 사내 IP·서버·폴더 같은 사내 정보. 이 파일과 commit 메시지에도 적지 않는다.

## 확정 사항
- 초안의 디자인과 화면 편집기를 유지한다. 여러 담당자가 함께 고친다.
- 로그인한 사람만 본다. 애드인과 같은 Firebase 계정을 쓴다.
- 지금은 GitHub Pages, 나중에 사내 서버로 옮긴다. 그래서 경로는 모두 상대 경로로 쓴다.
- 비용은 0원이 목표다. 유료 요금제가 필요하면 진행하지 말고 알린다.
- 라이브러리와 폰트는 CDN 없이 레포 안에 둔다. `.nojekyll`을 지우지 않는다.

## 권한과 보안
- 읽기·편집 권한은 화면에서 숨기는 것으로 끝내지 않고 Firestore 보안 규칙으로 막는다.
- 계정이 있는 사람은 모두 읽고, 편집자 명단(`manual_members`의 `role: editor`)에 있는 사람만 고친다. 명단은 콘솔에서만 바꾼다.
- 계정만 있으면 읽히므로 Firebase의 사용자 가입은 꺼 둔 상태를 유지한다.
- 애드인의 기존 로그인, 데이터, 보안 규칙에 영향을 주지 않는다.
- Firebase 콘솔 설정과 규칙 배포는 직접 하지 않는다. 바꿀 내용과 순서를 사용자에게 알린다.
- 본문은 보여 줄 때와 저장할 때 `js/clean.js`를 거친다. `index.html`의 CSP를 느슨하게 하지 않는다.

## 내용
- "작성 필요" 표시와 캡처 자리는 지우지 않는다. 사용자가 채운다.
- 모르는 내용은 지어내지 않는다. 버튼명과 입력값은 애드인 배포 버전의 코드로 확인하고, 애드인 코드는 읽기만 한다.
- 본문을 바꿀 때는 먼저 사용자에게 확인받는다.

## 작업 순서
1. 파일 분리와 문제 수정, 로컬 확인
2. 로그인과 Firestore 연결. 로그인하지 않으면 본문이 읽히지 않는지 확인
3. GitHub Pages 공개

단계마다 멈추고 확인받는다. commit과 push도 사용자가 확인한 뒤에 한다. push하면 바로 공개될 수 있다.

## 구조
- `index.html`, `css/style.css`: 화면
- `js/app.js`: 목차, 페이지 이동, 편집기
- `js/theme.js`: 다크·라이트 모드
- `js/clean.js`: 허용한 태그만 남기기
- `js/search.js`: 검색. 같은 뜻의 낱말은 `SAME`에 더한다
- `js/youtube.js`: 유튜브 링크를 재생 화면으로 바꾸기
- `js/store-firestore.js`, `js/gate.js`, `js/config.js`: Firestore 저장소, 로그인 화면, Firebase 웹 설정(웹 전용 키만)
- `js/store-preview.js`: 로컬 테스트용 저장소. localhost에서만 쓴다
- `js/backup.js`: 전체 백업과 내용 파일 불러오기. 처음 내용을 넣을 때도 쓴다
- `vendor/firebase/`, `fonts/pretendard/`: 외부 파일. 직접 고치지 않는다

저장소는 `start, load, save, reorder, putImage, getImage, putFigure, getFigure, allImages, history`를 갖춘다. 실패하면 반드시 오류를 던진다(삼키면 "저장했습니다"가 잘못 나온다). `save`는 `rev`가 다르면 덮어쓰지 않고 오류를 던진다.

매뉴얼은 버전별로 나누지 않고 항상 최신 버전 하나만 유지한다. 위쪽 버전 표시는 코드가 아니라 `site-version` 문서에 저장하며 편집자가 화면에서 바꾼다.

## 로컬 확인
`node tools/serve.mjs` 실행 후 `http://localhost:8080/dbm-manual/`. 주소에 `?reset`을 붙이면 처음 내용으로 돌아가고, `?firebase`를 붙이면 실제 Firestore에 연결한다.
