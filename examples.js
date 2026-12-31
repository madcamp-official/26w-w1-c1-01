
'use strict';
// Each row pairs a plain-language cue with a concrete prompt instruction.
const newTerms={
 ui:[
 ['toast','토스트','Toast',1,'저장한 뒤 잠깐 떴다가 저절로 사라지는 짧은 안내예요.','화면 아래 알림 메시지 잠시 떴다 사라짐 팝업 저장 완료','저장이 끝나면 화면 하단에 “저장했어요”를 2초간 띄워 줘. 사용자의 작업을 막지 않고 자동으로 사라지게 해 줘.'],
 ['sheet','바텀 시트','Bottom Sheet',2,'화면 아래에서 위로 올라오는 메뉴예요.','밑에서 슬라이드 올라오는 창 패널 하단 공유 메뉴','공유 버튼을 누르면 하단에서 공유 옵션 패널이 250ms 동안 올라오게 해 줘. 바깥을 누르거나 아래로 쓸면 닫히게 해 줘.'],
 ['drawer','내비게이션 드로어','Navigation Drawer',2,'화면 옆에서 밀려 나오는 메뉴예요.','햄버거 메뉴 왼쪽 오른쪽 사이드바 슬라이드 서랍 사이드 메뉴','메뉴 아이콘을 누르면 왼쪽에서 탐색 메뉴가 들어오고, 나머지 화면은 살짝 어두워지게 해 줘.'],
 ['carousel','캐러셀','Carousel',2,'사진을 옆으로 밀어 한 장씩 넘겨요. 아래 점은 현재 위치를 알려 줘요.','사진이 넘어가는 옆으로 넘기는 배너 슬라이드 슬라이더 캐러샐 카루셀 스와이프 이미지 갤러리','사진을 좌우로 밀어 한 장씩 볼 수 있게 해 줘. 아래에 사진 수만큼 점을 놓고 현재 사진의 점만 길게 표시해 줘.'],
 ['skeleton','스켈레톤 UI','Skeleton Screen',1,'로딩 중에 내용이 들어올 자리를 회색 틀로 먼저 보여 줘요.','불러오는 중 회색 박스 뼈대 반짝이는 로딩 빈자리 쉬머','데이터를 불러오는 동안 실제 카드와 같은 크기의 회색 자리 표시자를 보여 줘. 은은한 빛이 지나가고 로딩이 끝나면 내용으로 교체해 줘.'],
 ['badge','배지','Badge',1,'아이콘 모서리의 작은 점이나 숫자로 새 소식을 알려 줘요.','뱃지 알림 빨간 점 종 숫자 안 읽은 개수','종 아이콘 오른쪽 위에 읽지 않은 알림 수를 원형으로 표시해 줘. 0일 때는 숨기고 99개를 넘으면 99+로 표시해 줘.'],
 ['crumb','브레드크럼','Breadcrumb',2,'마지막 항목이 현재 위치예요. 밑줄 친 상위 항목을 누르면 그 단계로 돌아가요.','빵부스러기 카테고리 경로 홈 상위 폴더 위치 브레드크럼스 브레드크럼즈 breadcrumbs','페이지 제목 위에 홈부터 현재 페이지까지의 계층을 슬래시로 구분해 보여 줘. 상위 항목만 링크로 만들고 마지막 항목은 굵은 글자로 표시해 줘. 이동할 때마다 현재 위치에 맞춰 경로와 본문을 함께 갱신해 줘.'],
 ['stepper','수량 조절기','Input Stepper',0,'더하기와 빼기 버튼으로 수량을 한 단계씩 바꿔요.','숫자 증감 플러스 마이너스 스테퍼 카운터 수량','수량 양쪽에 빼기와 더하기 버튼을 두고 한 번 누를 때마다 1씩 바꿔 줘. 최솟값 1에서는 빼기를 비활성화해 줘.'],
 ['pagination','페이지네이션','Pagination',2,'긴 목록을 여러 페이지로 나눠 번호로 이동해요.','게시판 아래 숫자 페이지 넘기기 다음 목록 쪽수','목록 아래에 페이지 번호를 나열하고 현재 페이지를 강조해 줘. 다른 번호를 누르면 해당 페이지의 목록을 보여 줘.'],
 ['auto','자동 완성','Autocomplete',0,'글자를 입력하면 일치하는 후보가 아래에 나타나요.','검색창 검색어 추천 연관 단어 리스트 자동완성','검색어를 입력하면 일치하는 후보를 입력창 아래에 보여 줘. 방향키와 Enter 또는 터치로 선택할 수 있게 해 줘.'],
 ['chip','필터 칩','Filter Chip',0,'작고 둥근 선택지를 눌러 원하는 조건만 남겨요.','태그 검색 조건 알약 모양 둥근 버튼 여러개 필터링','여러 조건을 알약 모양 버튼으로 나열해 줘. 여러 개를 동시에 선택할 수 있고 선택한 조건에만 체크 표시를 넣어 줘.'],
 ['fab','플로팅 액션 버튼','Floating Action Button',2,'화면 위에 떠 있는 동그란 버튼으로 주요 작업을 시작해요.','fab 플러스 글쓰기 오른쪽 아래 고정 둥근 버튼','목록을 스크롤해도 오른쪽 아래에 원형 추가 버튼이 고정되게 해 줘. 누르면 새 글 작성 화면을 열어 줘.']
 ],
 design:[
 ['glass','글래스모피즘','Glassmorphism',3,'반투명한 유리 너머로 배경이 흐릿하게 비치는 모습이에요.','유리처럼 흐릿한 뿌연 유리창 반투명 투명하게 뒤가 비치는 젖빛 블러 배경 흐리게 글라스모피즘 서리','카드에 흰색을 22% 불투명도로 입히고 카드 뒤의 배경만 {v}px 흐리게 해 줘. 얇고 반투명한 흰색 테두리를 더하고 글자는 선명하게 유지해 줘.'],
 ['neo','뉴모피즘','Neumorphism',3,'같은 색 바탕에 밝고 어두운 그림자를 더해 양각이나 음각처럼 보여요.','눌린 버튼 말랑 입체 돌출 튀어나온 부드러운 그림자 음각 양각','버튼과 배경을 같은 연한 회색으로 맞춰 줘. 왼쪽 위는 밝고 오른쪽 아래는 어두운 그림자로 볼록하게 만들고, 누르면 안쪽 그림자로 바꿔 줘.'],
 ['gradient','선형 그라데이션','Linear Gradient',0,'한 방향을 따라 두 색이 부드럽게 이어져요.','그라디언트 그레이디언트 색깔 섞이는 배경 무지개 점점 변하는','배경색이 코랄에서 보라로 {v}도 방향을 따라 부드럽게 이어지게 해 줘.'],
 ['blur','블러','Blur',3,'윤곽을 부드럽게 흐려서 초점이 맞지 않는 듯 보여요.','사진이 흐릿한 흐리게 뿌옇게 가우시안 흐림 초점','이미지 자체에 반경 {v}px의 가우시안 흐림을 적용하고 모서리는 영역 안에서 잘라 줘.'],
 ['grain','필름 그레인','Film Grain',3,'고운 알갱이가 깔린 필름 사진 같은 질감이에요.','빈티지 거친 자글자글 까슬한 노이즈 잡지 종이 질감 아날로그','배경 이미지 위에 고운 흑백 입자 무늬를 {v}% 불투명도로 겹쳐 줘. 텍스트에는 입자가 들어가지 않게 해 줘.'],
 ['dots','도트 패턴','Dot Pattern',3,'일정한 간격으로 점을 반복해 만든 배경이에요.','땡땡이 점박이 격자 배경 모눈종이 작은 점','배경에 지름 3px의 작은 점을 가로세로 {v}px 간격으로 반복해 줘.'],
 ['glow','네온 글로우','Neon Glow',3,'글자나 도형 가장자리에서 네온처럼 빛이 퍼져요.','빛이 번지는 빛나는 형광 네온사인 발광 광채 후광 글자','어두운 배경 위에 밝은 민트색 글자를 두고 같은 색의 그림자를 겹쳐 {v}px까지 빛이 퍼지게 해 줘.'],
 ['stroke','텍스트 외곽선','Text Stroke',1,'글자 가장자리를 선으로 둘러 배경과 구분해요.','글씨 테두리 윤곽선 스트로크 아웃라인','굵은 제목 글자에 {v}px 두께의 짙은 외곽선을 넣어 배경과 구분해 줘.'],
 ['pixel','픽셀화','Pixelation',3,'이미지를 작은 네모 칸으로 바꿔 도트 게임처럼 보여요.','모자이크 픽셀아트 도트 레트로 게임 8비트 네모 블록','이미지를 한 칸이 약 {v}px인 격자로 줄인 뒤 최근접 이웃 방식으로 확대해 네모난 픽셀이 보이게 해 줘.'],
 ['duo','듀오톤','Duotone',0,'이미지의 어두운 곳과 밝은 곳을 두 가지 색으로 표현해요.','두가지색 사진 포스터 투톤 이색 흑백','이미지의 밝기에 따라 어두운 부분을 짙은 보라색, 밝은 부분을 연한 분홍색으로 매핑해 줘.'],
 ['mesh','메시 그라데이션','Mesh Gradient',0,'여러 위치에서 색이 번지며 물감처럼 섞이는 배경이에요.','몽환적인 알록달록 오로라 그라디언트 메쉬 색깔 얼룩 물감','민트, 보라, 분홍색이 화면의 서로 다른 지점에서 퍼져 경계 없이 섞이게 해 줘.'],
 ['dash','점선 테두리','Dashed Border',2,'짧은 선을 띄엄띄엄 이어서 영역을 표시해요.','박스 점선 대시 파일 업로드 드롭존','파일을 놓을 영역을 2px 두께의 둥근 점선 테두리로 감싸고 파일을 끌어오면 실선으로 바꿔 줘.']
 ],
 motion:[
 ['press','눌림 효과','Press Feedback',0,'버튼을 누르는 동안 살짝 들어갔다가 손을 떼면 돌아와요.','버튼을 누르면 살짝 들어가요 눌리는 클릭 작아지는 꾹 입체 누를 때 눌렀을 때','버튼을 누르는 동안 아래로 5px 이동시키고 아래쪽 그림자를 없애 줘. 손을 떼면 120ms 안에 원래 위치와 그림자로 돌아오게 해 줘.'],
 ['hover','호버 효과','Hover Effect',0,'마우스를 올리면 요소가 살짝 떠올라요. 터치로도 확인할 수 있어요.','커서 마우스 갖다 대면 위로 떠오르는 카드 마우스오버','카드에 커서를 올리면 180ms 동안 6px 떠오르고 그림자가 넓어지게 해 줘. 키보드 포커스에도 같은 효과를 줘.'],
 ['ripple','리플 효과','Ripple Effect',0,'누른 지점에서 물결처럼 원이 퍼져 나가요.','클릭 물방울 물결 파동 동심원 터치 원 퍼지는','클릭한 위치에서 반투명한 원이 600ms 동안 버튼 가장자리까지 커지면서 사라지게 해 줘. 버튼 밖으로는 넘치지 않게 해 줘.'],
 ['bounce','바운스','Bounce',2,'공이 통통 튀듯 움직임이 점점 작아져요.','통통 튕기는 탱탱 점프 탄성 위아래','아이콘이 40px 위로 튄 뒤 18px, 7px로 높이를 줄여 가며 800ms 안에 제자리에 멈추게 해 줘.'],
 ['shake','흔들림','Shake',0,'오류가 났을 때 입력칸을 좌우로 빠르게 흔들어 알려요.','덜덜 진동 떨림 입력 틀리면 에러 흔들리는','입력값이 잘못되면 오류 문구와 함께 입력칸을 350ms 동안 좌우로 6px씩 세 번 흔들어 줘.'],
 ['flip','카드 뒤집기','Card Flip',1,'카드를 돌려 앞면과 뒷면을 번갈아 보여 줘요.','뒤집히는 뒤집으면 회전 앞뒤 플립 3d','카드를 누르면 세로축을 중심으로 500ms 동안 180도 돌려 뒷면을 보여 주고 다시 누르면 앞면을 보여 줘.'],
 ['fade','페이드 인','Fade In',1,'투명한 상태에서 점점 선명하게 나타나요.','서서히 보이는 천천히 나타나는 부드럽게 등장 투명','요소가 처음 보일 때 위치를 유지한 채 불투명도를 0%에서 100%까지 800ms 동안 높여 줘.'],
 ['slide','슬라이드 인','Slide In',1,'화면 밖에서 안으로 미끄러지듯 들어와요.','옆에서 날아오는 오른쪽 등장 밀려오는','패널이 오른쪽 바깥에서 제자리까지 400ms 동안 미끄러져 들어오게 해 줘. 끝에 가까워질수록 느려지게 해 줘.'],
 ['typing','타이핑 효과','Typewriter Effect',2,'키보드로 치듯 글자가 한 글자씩 나타나요.','타자기 텍스트 한자씩 입력 글씨 써지는 타닥','제목을 한 글자씩 100ms 간격으로 보여 주고, 입력이 끝나면 커서를 숨겨 줘. 한글 음절은 쪼개지지 않게 해 줘.'],
 ['pulse','펄스','Pulse',2,'숨을 쉬듯 천천히 커졌다가 작아져요.','두근두근 심장 박동 크기 반복 깜빡이는 강조','강조할 아이콘을 원래 크기의 125%까지 부드럽게 키웠다가 줄여 줘. 1초 간격으로 두 번만 반복해 줘.'],
 ['spin','스피너','Spinner',2,'작업이 진행 중임을 회전하는 원으로 알려요.','로딩 중 돌아가는 빙글빙글 원 대기','응답을 기다리는 동안 일부가 열린 원을 초당 한 바퀴씩 회전시키고 응답이 도착하면 숨겨 줘.'],
 ['zoom','줌 인','Zoom In',1,'이미지의 바깥 틀은 그대로 두고 안쪽 장면만 확대해요.','확대 사진 커지는 가까이 다가오는 돋보기','사진을 누르면 틀 안에서 중심을 기준으로 1.4배 확대해 줘. 350ms 동안 전환하고 다시 누르면 원래 크기로 되돌려 줘.']
 ]
};


function landscape(n=0){
 const [sky,sun,hill,near,sea]=[['#87c9ff','#ffde67','#319782','#125a54','#88e4de'],['#ffc08f','#fff390','#c26172','#5a326c','#fe9574'],['#6860c6','#fffad7','#42489f','#212153','#7977e2']][n];
 return `<svg class="scene" aria-hidden="true" viewBox="0 0 300 165" preserveAspectRatio="xMidYMid slice"><rect width="300" height="165" fill="${sky}"/><circle cx="${201-n*44}" cy="${51+n*3}" r="30" fill="${sun}"/><path fill="#fff" d="M24 46h80c-2-8-8-14-17-12-6-20-32-19-37-2-12-4-21 3-26 14Z"/><path fill="${hill}" d="M0 103 77 49 101 77 130 62 194 107 244 66 300 91V165H0Z"/><path fill="#fff" d="m50 68 27-19 19 22-15-8-6 6-8-5Z"/><path fill="${sea}" d="M0 109H300V165H0Z"/><path d="M114 119h58m-35 7h26m12-10h16m-36 22h-40" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path fill="${near}" d="M0 87Q62 96 107 150L0 165ZM300 83Q240 84 161 165H300Z"/><path fill="${near}" d="m32 61-20 50h40ZM63 85l-22 44h44ZM272 47l-21 61h42Zm-33 28-16 43h32Z"/></svg>`;
}
function visualDemo(box,t,complete){
 const q=s=>box.querySelector(s),all=s=>Array.from(box.querySelectorAll(s));
 const show=s=>box.innerHTML=s;
 const push=(label,cls='')=>`<button class="play ${cls}">${label}</button>`;
 const set=html=>show(`<div class="stack">${html}</div>`);
 const id=t.id;
 const effects={
  glass:[0,24,9,'유리 흐림',`<div class="glass-panel"><i>✧</i><b>Glass</b></div>`],
  gradient:[0,360,120,'색의 방향',''],mesh:[0,100,32,'색의 위치',''],
  blur:[0,10,3,'흐림',landscape()],grain:[0,100,38,'입자 농도',landscape(1)+'<canvas width="360" height="180"></canvas>'],
  glow:[0,40,22,'빛 번짐','<b>Neon</b>'],stroke:[0,5,2,'선 두께','<b>Type</b>'],
  dots:[7,36,16,'점 간격',''],pixel:[2,20,8,'픽셀 크기',landscape()+'<canvas></canvas>']
 };
 if(effects[id]){
  const [min,max,value,label,drawing]=effects[id];
  show(`<div class="art fx-${id}">${drawing}</div><input class="artslider" type="range" min="${min}" max="${max}" value="${value}" aria-label="${label}">`);
  const a=q('.art'),r=q('input'),cv=q('canvas');
  if(id==='grain'){
   const ctx=cv.getContext('2d'),im=ctx.createImageData(360,180);
   for(let j=0;j<im.data.length;j+=4){const k=Math.random()*255;im.data.set([k,k,k,255],j)}
   ctx.putImageData(im,0,0);
  }
  let img;
  function paint(){
   const v=+r.value;
   r.style.setProperty('--val',(v-min)/(max-min)*100+'%');
   a.style.setProperty('--size',v+'px');
   a.style.setProperty('--angle',v+'deg');
   a.style.setProperty('--pos',v+'%');
   if(id==='grain')cv.style.opacity=v/100;
   if(id==='pixel'&&img.naturalWidth){
    cv.width=Math.ceil(a.clientWidth/v)||40;cv.height=Math.ceil(a.clientHeight/v)||20;
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
   }
  }
  if(id==='pixel'){
   img=new Image();img.onload=paint;
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(q('svg').outerHTML.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="300" height="165" '));
  }
  r.oninput=()=>{paint();complete()};paint();return;
 }
 const motions={bounce:'통통',shake:'입력 오류',fade:'나타나기',slide:'들어오기',pulse:'두근',spin:'불러오기'};
 if(motions[id]){
  set(`<span class="sample-motion ${id}">${id==='spin'?'':motions[id]}</span>${push('재생')}`);
  q('button').onclick=()=>{
   const el=q('.sample-motion');el.classList.remove('playing');void el.offsetWidth;el.classList.add('playing');complete();
  };return;
 }
 switch(id){
 case 'press':show(`<button class="big-press">꾹 눌러 보세요<svg aria-hidden="true" width="31" height="31" viewBox="0 0 32 32"><path d="M5 12 8 3m6 14 9-10m-3 18 10-3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>`);
 q('button').onclick=()=>{const b=q('button');b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),210);complete()};return;
 case 'hover':show(push('마우스를 올려 보세요','hover-card'));q('button').onpointerenter=complete;break;
 case 'ripple':show(push('아무 곳이나 눌러요','ripple-box'));q('button').onclick=e=>{
  const b=e.currentTarget,c=document.createElement('i'),r=b.getBoundingClientRect();
  c.style.left=(e.detail?e.clientX-r.x:r.width/2)+'px';c.style.top=(e.detail?e.clientY-r.y:r.height/2)+'px';b.append(c);setTimeout(()=>c.remove(),700);complete();
 };return;
 case 'flip':show('<button class="flip-box"><b>앞면</b><b>뒷면</b></button>');break;
 case 'typing':set('<b>한 글자씩 써져요.</b>'+push('재생'));{
  let timer;q('button').onclick=()=>{clearInterval(timer);let n=0;const label=q('b'),message='한 글자씩 써져요.';label.textContent='│';timer=setInterval(()=>{label.textContent=message.slice(0,++n)+(n<message.length?'│':'');if(n>=message.length)clearInterval(timer)},100);complete()};
 }return;
 case 'zoom':case 'duo':show(`<button class="picture fx-${id}" aria-label="${t.ko} 전환">${landscape(1)}</button>`);break;
 case 'neo':show('<button class="neo-key">눌러 보기</button>');break;
 case 'dash':show('<button class="dash-box">파일 놓기</button>');break;
 case 'carousel':{
  show(`<div class="slides"><div class="strip">${[0,1,2].map(n=>`<button aria-label="다음 사진">${landscape(n)}</button>`).join('')}</div></div><div class="slide-dots">${[1,2,3].map(i=>`<button aria-label="사진 ${i}"></button>`).join('')}</div>`);
  let current=0,start=0,swipe=false;
  function go(n){
   current=(n+3)%3;
   q('.strip').style.transform=`translateX(${-current*100}%)`;
   all('.slide-dots button').forEach((el,i)=>el.setAttribute('aria-pressed',i===current));
   all('.strip button').forEach((el,i)=>el.tabIndex=i===current?0:-1);
  }
  all('.slide-dots button').forEach((el,i)=>el.onclick=()=>{go(i);complete()});
  const s=q('.slides');s.onpointerdown=e=>{start=e.clientX;swipe=false;s.setPointerCapture(e.pointerId)};
  s.onpointerup=e=>{if(Math.abs(e.clientX-start)>20){go(current+(e.clientX<start?1:-1));swipe=true;complete()}};
  s.onclick=e=>{if(!swipe||!e.detail){go(current+1);complete()}swipe=false};
  s.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){go(current+(e.key==='ArrowRight'?1:-1));all('.strip button')[current].focus({preventScroll:true});complete()}};
  go(0);return;
 }
 case 'toast':{
  show(push('저장하기')+'<span class="pop-message" role="status"></span>');
  let timer;q('button').onclick=()=>{clearTimeout(timer);q('span').textContent='저장했어요';timer=setTimeout(()=>q('span').textContent='',2000);complete()};return;
 }
 case 'drawer':case 'sheet':case 'fab':{
  show((id==='fab'?'<div class="mock-lines"></div><button class="floating" aria-label="글쓰기">+</button>':push(id==='sheet'?'공유하기':'메뉴 열기'))+`<div class="mini-overlay" hidden><div class="panel-${id}"><b>${id==='drawer'?'홈　설정':id==='sheet'?'링크 공유　메일 전송':'새 글 작성'}</b><button aria-label="닫기">${icon('close',18)}</button></div></div>`);
  const layer=q('.mini-overlay'),open=q('button');const close=()=>{layer.hidden=true;open.focus({preventScroll:true})};
  open.onclick=()=>{layer.hidden=false;q('.mini-overlay button').focus({preventScroll:true});complete()};
  layer.onclick=close;layer.onkeydown=e=>{if(e.key==='Escape')close()};let y;
  layer.onpointerdown=e=>y=e.clientY;layer.onpointerup=e=>{if(e.clientY-y>20)close()};return;
 }
 case 'skeleton':show(`<button class="skeleton-box" aria-label="로딩 전후 전환"><i></i><span><b>용어블록</b><br>불러오기 완료</span></button>`);break;
 case 'badge':show('<button class="bell" aria-label="알림 읽기 전환"><svg width="58" height="58" viewBox="0 0 60 60"><path d="M9 44Q14 39 14 28A16 16 0 0 1 46 28Q46 39 51 44ZM24 49Q30 59 36 49" stroke="#191a19" stroke-width="3" fill="#fff" stroke-linejoin="round"/></svg><b>3</b></button>');break;
 case 'crumb':{
  const shop={옷:{셔츠:['린넨 셔츠','데님 셔츠'],바지:['청바지','면바지']},신발:{운동화:['러닝화','테니스화'],부츠:['앵클부츠','레인부츠']}};
  show('<div class="shop-demo"><div role="navigation" aria-label="쇼핑몰 예시 경로"><ol class="crumbs"></ol></div><div class="shop-list" aria-live="polite" aria-atomic="true"></div></div>');
  const trail=q('.crumbs'),list=q('.shop-list');
  function visit(path,initial=false){
   const titles=['홈',...path];
   const contents=path.reduce((node,key)=>node[key],shop);
   const leaf=Array.isArray(contents);
   trail.innerHTML=titles.map((name,index)=>{
    const element=index===path.length
     ? `<span aria-current="page" tabindex="-1">${name}</span>`
     : `<button type="button">${name}</button>`;
    return `<li>${index?'<span aria-hidden="true">/</span>':''}${element}</li>`;
   }).join('');
   all('.crumbs button').forEach((b,index)=>b.onclick=()=>visit(path.slice(0,index)));
   const items=leaf?contents:Object.keys(contents);
   list.innerHTML=`<strong>${leaf?path.at(-1)+' 상품':'하위 카테고리'}</strong><ul>${items.map(name=>
    leaf?`<li>${name}</li>`:`<li><button type="button">${name}</button></li>`
   ).join('')}</ul>`;
   all('.shop-list button').forEach((b,index)=>b.onclick=()=>visit([...path,items[index]]));
   if(!initial){
    complete();
    q('[aria-current="page"]').focus({preventScroll:true});
   }
  }
  visit(['옷','셔츠'],true);
  return;
 }
 case 'stepper':show('<div class="num"><button aria-label="수량 빼기" disabled>−</button><output>1</output><button aria-label="수량 더하기">+</button></div>');all('button').forEach((b,i)=>b.onclick=()=>{let n=+q('output').textContent+(i?1:-1);q('output').textContent=n;all('button')[0].disabled=n===1;complete()});return;
 case 'pagination':set('<output>첫 번째 페이지</output><div class="seg"><button aria-pressed="true">1</button><button>2</button><button>3</button></div>');
 all('button').forEach((b,i)=>b.onclick=()=>{q('output').textContent=['첫','두','세'][i]+' 번째 페이지';all('button').forEach(a=>a.setAttribute('aria-pressed',a===b));complete()});return;
 case 'auto':show('<label>과일 <input class="field" placeholder="사과를 입력해 보세요" list="fruit-list" autocomplete="off"></label><datalist id="fruit-list"><option>사과</option><option>사과 주스</option><option>사과 파이</option><option>바나나</option><option>딸기</option></datalist>');q('input').oninput=complete;return;
 case 'chip':show('<div class="chips"><button>여행</button><button>음악</button><button>운동</button></div>');break;
 }
 all('button').forEach(b=>{
  b.setAttribute('aria-pressed','false');
  b.onclick=()=>{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');complete()};
 });
}

